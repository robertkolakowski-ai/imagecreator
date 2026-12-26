import { ParsedStudioIntent, PortraitRetouchDirectives } from '../types';
import {
  enrichNorwegianLandmarks,
  extractQuotedText,
  translateNorwegianConceptToStudioEnglish,
} from './dictionary';

const CONVERSATIONAL_PREFIX_RE =
  /^(?:hei[,!\s]+)?(?:kan\s+du\s+|kunne\s+du\s+|vil\s+du\s+|vær\s+så\s+snill\s+(?:og|å)\s+|jeg\s+(?:vil|ønsker|skulle\s+ønske)\s+(?:gjerne\s+)?(?:at\s+du\s+|å\s+)?|prøv\s+å\s+|sørg\s+for\s+(?:å|at)\s+|gjør\s+sånn\s+at\s+|hadde\s+vært\s+(?:fint|supert|flott)\s+(?:om\s+du\s+|å\s+)?)+/giu;

const KEEP_CLOTHES_RE =
  /\b(?:behold|ikke\s+(?:bytt|skift|endre)|samme)\s+(?:klær(?:ne)?|antrekk(?:et)?|genser(?:en)?|skjort(?:a|en)|jakk(?:a|en))(?![\p{L}])/iu;

const GARMENT_RE =
  /\b(?:blazer|dressjakke|dress|skjorte|genser|pologenser|merinogenser|hettegenser|t-skjorte|kjole|bluse|frakk|jakke|cardigan|bunad)\b/iu;

const withoutTieNegation = (text: string): string =>
  text.replace(/\b(?:uten|ikke(?:\s+ha)?|dropp|fjern|ta\s+(?:av|bort|vekk))\s+slips(?:et)?\b/giu, '');

const CHANGE_CLOTHES_RE =
  /\b(?:bytt(?:e)?|skift(?:e)?|endre|ta\s+på|nye?|nytt|andre|annet)\s+(?:(?:på\s+)?meg\s+)?(?:til\s+)?(?:(?:en|et|ei)\s+)?(?:klær(?:ne)?|antrekk(?:et)?|dress(?:en)?|blazer(?:en)?|skjort(?:e|a|en)|genser(?:en)?|jakk(?:e|a|en)|kjole(?:n)?)(?![\p{L}])/iu;

const REPLACE_PERSON_RE =
  /(?<!\p{L})(?:bytt(?:e)?(?:\s+ut)?|skift(?:e)?\s+ut|erstatt(?:e)?|replace|swap(?:\s+out)?)\s+(?:the\s+)?(?:henne|ham|han|hun|meg|oss|dem|personen|mannen|kvinnen|kvinna|dama|damen|jenta|jenten|gutten|barnet|her|him|me|them|person|man|woman|girl|boy|child)\s+(?:med|til|mot|with|for|by)(?!\p{L})/iu;

/** Personen i bildet skal byttes ut. Da må vi verken låse ansiktet eller retusjere huden. */
export function replacesPerson(text: string): boolean {
  return REPLACE_PERSON_RE.test(text);
}

/**
 * Fjerner høflighetsfraser og spørsmålsform ("kan du fjerne...", "jeg vil gjerne ha...")
 * slik at bilde-modeller får rene, direkte visuelle instrukser uten spørsmålstegn.
 */
export function stripConversationalWrappers(text: string): string {
  return text
    .trim()
    .replace(CONVERSATIONAL_PREFIX_RE, '')
    .replace(/\bkan\s+du\s+(fjerne|dempe|glatte|redusere|legge\s+til|bytte|endre|gjøre|lage|ta\s+bort|fikse|lysne)\b/giu, '$1')
    .replace(/\?+$/g, '')
    .trim();
}

/**
 * Analyserer brukerens norske eller engelske beskjed semantisk:
 * - Fanger opp gradering ("litt" vs "en større del av" vs "helt")
 * - Trekker ut negasjoner ("uten slips", "ikke briller", "ingen tekst") UT av positiv prompt og INN i negativ prompt
 * - Oppdager om brukerens fritekst overstyrer klær eller bakgrunn (slik at stilpakker ikke motarbeider brukeren)
 * - Setter eksakte tallverdier for portrett-retusj (rynker, under-øyne, hudglød, øyeskarphet)
 */
export function parseSemanticStudioIntent(
  rawPrompt: string,
  userPriorityNote = '',
  preTranslatedEnglish?: string
): ParsedStudioIntent {
  const trimmedNote = userPriorityNote.trim();
  const trimmedRaw = rawPrompt.trim();
  const combinedNo =
    trimmedNote && trimmedRaw.toLowerCase().includes(trimmedNote.toLowerCase())
      ? trimmedRaw
      : [trimmedNote, trimmedRaw].filter(Boolean).join('. ');
  const focusText = (trimmedNote || trimmedRaw).toLowerCase();
  const fullLower = combinedNo.toLowerCase();

  const actionsNo: string[] = [];
  const extractedNegativesEn: string[] = [];
  const extraEnglishDirectives: string[] = [];

  const retouch: PortraitRetouchDirectives = {
    wrinkleSmoothPct: 0,
    underEyeBrightenPct: 0,
    skinGlowWarmth: 0,
    eyeClarityPct: 0,
    keepOriginalClothes: false,
    keepOriginalBackground: false,
  };

  // 0. HELHETLIG «GJØR BILDET OPTIMALT FOR LINKEDIN»-INTENSJON (som i Arena-eksempelet!)
  if (
    /optimalt?\s+for\s+linkedin|optimaliser(?:e)?\s+(?:bildet\s+)?for\s+linkedin|perfekt\s+(?:til|for)\s+linkedin|oppgrader\s+til\s+linkedin/iu.test(
      fullLower
    )
  ) {
    retouch.wrinkleSmoothPct = Math.max(retouch.wrinkleSmoothPct, 48);
    retouch.underEyeBrightenPct = Math.max(retouch.underEyeBrightenPct, 45);
    retouch.skinGlowWarmth = retouch.skinGlowWarmth || 18;
    retouch.eyeClarityPct = Math.max(retouch.eyeClarityPct, 55);
    const changesClothes =
      !KEEP_CLOTHES_RE.test(fullLower) &&
      (CHANGE_CLOTHES_RE.test(fullLower) || GARMENT_RE.test(withoutTieNegation(focusText)));
    const choosesBackground = /bakgrunn|utendørs/iu.test(fullLower);
    retouch.keepOriginalClothes = !changesClothes;
    actionsNo.push('Helhetlig LinkedIn-optimalisering (studiolys, frisk hud & skarpt blikk)');
    extraEnglishDirectives.push(
      'upgrade this photo into an optimal executive LinkedIn portrait with flattering soft three-point studio lighting, subtle warm skin tone balance, gently softened fatigue lines, and crisp natural eye catchlights, while preserving the exact same person and hair'
    );
    if (!choosesBackground) {
      extraEnglishDirectives.push('a clean softly vignetted slate-blue/gray studio portrait backdrop');
    }
    if (!changesClothes) extraEnglishDirectives.push('preserve the existing attire');
  }

  // 1. RYNKER, HUDLINJER & FORYNGELSE (med presis norsk gradering!)
  const mentionsWrinklesOrAging =
    /rynke|furer|linjer\s+i\s+(?:ansikt|panne|hud)|smilerynker|kråketær|glatt(?:ere|e)?\s+(?:ut\s+)?hud|yngre|foryng|wrinkle|forehead\s+lines|crow'?s\s+feet|smoother\s+skin/iu.test(
      fullLower
    );

  if (mentionsWrinklesOrAging) {
    const isStrong =
      /større\s+del|store\s+deler|mesteparten|mye\s+mindre|kraftig|betydelig|ekstra|veldig|alle\s+rynke|helt\s+glatt|\b(?:8|10|12|15)\s*år\s+yngre|mye\s+yngre|major|most\s+of\s+the\s+wrinkles|significantly/iu.test(
        fullLower
      );
    const isSubtle =
      /\blitt\s+(?:mindre\s+rynke|glattere)|svakt|forsiktig|diskret|ørlite/iu.test(
        fullLower
      ) && !isStrong;

    if (isStrong) {
      retouch.wrinkleSmoothPct = 86;
      actionsNo.push('Sterk rynkedemping (86 %)');
      extraEnglishDirectives.push(
        'dramatically smooth and remove the majority of facial wrinkles, deep forehead creases, crow’s feet, and nasolabial lines for a noticeably younger, well-rested natural skin appearance'
      );
    } else if (isSubtle) {
      retouch.wrinkleSmoothPct = 52;
      actionsNo.push('Naturlig lett rynkedemping (52 %)');
      extraEnglishDirectives.push(
        'gently soften fine facial lines and forehead creases while keeping natural character'
      );
    } else {
      retouch.wrinkleSmoothPct = 74;
      actionsNo.push('Tydelig rynke- & linjedemping (74 %)');
      extraEnglishDirectives.push(
        'visibly smooth facial wrinkles, forehead lines, and crow’s feet for refreshed smooth skin'
      );
    }
  }

  // 2. POSER / MØRKE RINGER UNDER ØYNENE / TRØTTHET
  if (
    /poser\s+under\s+øynene|mørke\s+ringer|trøtt(?:e)?\s+(?:ut|øyne|ansikt)|uthvilt|friskere\s+blikk|under[\s-]eye|dark\s+circles|eye\s+bags/iu.test(
      fullLower
    )
  ) {
    retouch.underEyeBrightenPct = 75;
    if (retouch.wrinkleSmoothPct < 55) retouch.wrinkleSmoothPct = 58;
    actionsNo.push('Lysner mørke ringer/poser under øynene');
    extraEnglishDirectives.push(
      'remove dark under-eye circles and eye bags for a bright, well-rested look'
    );
  }

  // 3. HUDGLØD, VARME ELLER DEMPING AV RØDHET
  if (
    /glød|solglød|litt\s+brun|solbrun|mindre\s+blek|varmere\s+hud|friskere\s+(?:hud|farge)|healthy\s+glow|warmer\s+skin/iu.test(
      fullLower
    )
  ) {
    retouch.skinGlowWarmth = 34;
    actionsNo.push('Varmere, friskere hudglød');
    extraEnglishDirectives.push('healthy warm Scandinavian skin glow and even complexion');
  } else if (/mindre\s+rød|demp(?:e)?\s+rødhet|rødflammet|redness/iu.test(fullLower)) {
    retouch.skinGlowWarmth = -25;
    actionsNo.push('Demper rødhet i huden');
    extraEnglishDirectives.push('even neutral skin tone without facial redness');
  }

  // 4. ØYEGLANS & SKARPHET I BLIKKET
  if (
    /klarere\s+blikk|øyeglans|lysglimt\s+i\s+blikket|skarpere\s+øyne|liv\s+i\s+øynene|catchlight/iu.test(
      fullLower
    )
  ) {
    retouch.eyeClarityPct = 65;
    actionsNo.push('Klarere blikk & øyeglans');
    extraEnglishDirectives.push('tack-sharp iris detail with natural studio catchlights in the eyes');
  }

  // 5. SMIL & ANSIKTSUTTRYKK
  if (/stort\s+smil|bredt\s+smil|vis(?:e)?\s+tenner|smil\s+mye/iu.test(fullLower)) {
    actionsNo.push('Åpent, bredt smil');
    extraEnglishDirectives.push('a warm, confident open smile showing natural teeth');
  } else if (/varmere\s+smil|vennlig(?:ere)?\s+smil|litt\s+mer\s+smil|smil(?:ende)?/iu.test(fullLower)) {
    actionsNo.push('Varmt, vennlig smil');
    extraEnglishDirectives.push('a warm, approachable natural smile');
  } else if (/seriøs|alvorlig|uten\s+smil|nøytralt\s+ansikt/iu.test(fullLower)) {
    actionsNo.push('Rolig, seriøst uttrykk');
    extraEnglishDirectives.push('a calm, composed executive expression');
  }

  // 6. NEGASJONER & EKSKLUSJONER (flyttes ut av positiv prompt så AI ikke tegner det du ba om å slippe!)
  if (/\b(?:uten|ikke(?:\s+ha)?|dropp|fjern|ta\s+(?:av|bort|vekk))\s+slips(?:et)?\b/iu.test(fullLower)) {
    actionsNo.push('Uten slips (åpen skjortekrage)');
    extraEnglishDirectives.push('open shirt collar with a bare neck');
    extractedNegativesEn.push('necktie, tie, bow tie');
  } else if (/\b(?:med|behold|legg\s+til|ha\s+på)\s+slips(?:et)?\b/iu.test(fullLower)) {
    actionsNo.push('Med slips');
    extraEnglishDirectives.push('wearing a classic silk necktie');
  }

  const wantsGlassesRemoved =
    /\b(?:uten|ikke(?:\s+ha)?|dropp|ta\s+(?:av|bort|vekk))\s+(?:briller|brillene|brilleglass(?:ene)?)\b/iu.test(
      fullLower
    ) || /\bfjern\s+(?:briller|brillene|brilleglass(?:ene)?)\b/iu.test(fullLower);
  const wantsGlassesKept = /\b(?:med|behold|ha\s+på)\s+(?:briller|brillene)\b/iu.test(fullLower);
  const mentionsGlare =
    /gjenskinn\s+i\s+(?:brille(?:ne|r|glass(?:ene)?)?|glass(?:ene)?)|lysrefleks(?:er)?\s+i\s+(?:eventuelle\s+)?(?:brille(?:ne|r|glass(?:ene)?)?|glass(?:ene)?)/iu.test(
      fullLower
    );

  if (wantsGlassesRemoved && !wantsGlassesKept && !mentionsGlare) {
    actionsNo.push('Uten briller');
    extraEnglishDirectives.push('clear bare face with unobstructed eyes and no eyewear');
    extractedNegativesEn.push('eyeglasses, spectacles, glasses, sunglasses, frames');
  } else if (mentionsGlare) {
    actionsNo.push('Fjerner brillegjenskinn');
    extraEnglishDirectives.push(
      'keep eyeglasses but with crystal-clear anti-reflective lenses and zero glare or reflections'
    );
    extractedNegativesEn.push('lens glare, green reflection on glasses, eyeglass reflections');
  }

  if (/\b(?:uten|ikke(?:\s+ha)?|fjern|ta\s+bort|barber\s+bort)\s+(?:skjegg(?:et)?|bart(?:en)?)|glattbarbert/iu.test(fullLower)) {
    actionsNo.push('Glattbarbert (uten skjegg)');
    extraEnglishDirectives.push('clean-shaven smooth jawline');
    extractedNegativesEn.push('beard, mustache, heavy stubble, facial hair');
  }

  if (/\b(?:uten|ingen|ikke(?:\s+noe)?)\s+(?:tekst|skrift|bokstaver|logo|vannmerke)\b/iu.test(fullLower)) {
    actionsNo.push('Helt uten tekst/logo');
    extractedNegativesEn.push('text, letters, words, typography, signage, logo, watermark');
  }

  // 7. KLÆR- OG BAKGRUNNS-OVERSTYRING (hindrer at LinkedIn-pakker overkjører brukerens egen beskjed!)
  if (KEEP_CLOTHES_RE.test(focusText)) {
    retouch.clothesFromText = true;
    retouch.keepOriginalClothes = true;
    actionsNo.push('Beholder eksisterende klær fra bildet');
    extraEnglishDirectives.push('keep the exact original clothing from the input photo unchanged');
  } else if (trimmedNote && GARMENT_RE.test(withoutTieNegation(focusText))) {
    retouch.customClothesNo = trimmedNote;
    actionsNo.push(`Eget klesvalg: «${trimmedNote.slice(0, 42)}»`);
  } else if (CHANGE_CLOTHES_RE.test(focusText)) {
    retouch.clothesFromText = true;
    actionsNo.push('Bytter klær');
  }

  if (
    /\b(?:behold|ikke\s+(?:bytt|skift|endre)|samme)\s+(?:[\p{L}\s]{0,28}\s+og\s+)?bakgrunn(?:en)?\b/iu.test(
      focusText
    )
  ) {
    retouch.keepOriginalBackground = true;
    actionsNo.push('Beholder original bakgrunn');
    extraEnglishDirectives.push('keep the original background environment intact');
  } else if (
    trimmedNote &&
    /\b(?:bakgrunn(?:en)?|foran\s+(?:en|et)|i\s+et\s+(?:bibliotek|studio|kontor)|utendørs|ved\s+sjøen|på\s+fjellet|i\s+skogen|hvit\s+bakgrunn|mørk\s+bakgrunn)\b/iu.test(
      focusText
    )
  ) {
    retouch.customBackgroundNo = trimmedNote;
    actionsNo.push('Tilpasset bakgrunn fra din beskjed');
  }

  // 8. HÅR-JUSTERINGER
  if (/flisete\s+hårstrå|rydd\s+opp\s+hår|velstelt\s+(?:og\s+naturlig\s+)?hår/iu.test(fullLower)) {
    actionsNo.push('Rydder flisete hårstrå');
    extraEnglishDirectives.push('neatly groomed natural hair without stray flyaway hairs');
  } else if (/kortere\s+hår|lengre\s+hår|mer\s+volum\s+i\s+håret/iu.test(focusText)) {
    actionsNo.push('Tilpasser frisyre etter instruks');
  }

  // 9. Eksakt sitert tekst for skilt/logo
  const exactTextToRender = extractQuotedText(combinedNo);
  if (exactTextToRender) {
    actionsNo.push(`Eksakt tekst: "${exactTextToRender}"`);
  }

  // 10. Rens bort negasjonsfeller fra råteksten før engelsk oversettelse
  const cleanedForTranslation = stripConversationalWrappers(combinedNo)
    .replace(/\b(?:uten|ikke(?:\s+ha)?|dropp)\s+slips(?:et)?\b/giu, 'med åpen skjortekrage')
    .replace(/\b(?:uten|ikke(?:\s+ha)?|dropp|fjern|ta\s+av)\s+(?:briller|brillene)\b/giu, 'med klart ansikt')
    .replace(/\b(?:uten|ingen)\s+(?:tekst|skrift|logo)\b/giu, 'med ren flate');

  const baseTranslated =
    preTranslatedEnglish && preTranslatedEnglish.trim().length > 0
      ? stripConversationalWrappers(preTranslatedEnglish)
          .replace(/^can\s+you\s+(?:please\s+)?/i, '')
          .replace(/^please\s+/i, '')
      : enrichNorwegianLandmarks(
          translateNorwegianConceptToStudioEnglish(cleanedForTranslation),
          combinedNo
        );

  // Sett brukerens prioriterte ønsker ALLER FØRST i den engelske instruksen!
  const englishParts = [
    ...extraEnglishDirectives,
    baseTranslated,
  ].filter(Boolean);

  // Dedupliser identiske fragmenter
  const seen = new Set<string>();
  const dedupedEnglish = englishParts.filter((part) => {
    const key = part.toLowerCase().trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  if (actionsNo.length === 0 && combinedNo.trim()) {
    actionsNo.push(
      `Motiv & stil: «${stripConversationalWrappers(userPriorityNote || rawPrompt).slice(0, 58)}»`
    );
  }

  if (replacesPerson(combinedNo)) {
    actionsNo.unshift('Bytter ut personen');
    retouch.wrinkleSmoothPct = 0;
    retouch.underEyeBrightenPct = 0;
    retouch.skinGlowWarmth = 0;
    retouch.eyeClarityPct = 0;
  }

  const understoodSummaryNo =
    actionsNo.length > 0
      ? `Forstått: ${actionsNo.slice(0, 4).join(' · ')}`
      : 'Klar til å tolke instruksen din';

  return {
    understoodSummaryNo,
    detectedActionsNo: actionsNo,
    englishVisualDirective: dedupedEnglish.join(', '),
    extractedNegativesEn: Array.from(new Set(extractedNegativesEn)),
    exactTextToRender,
    retouchDirectives: retouch,
    interpreterEngine: 'Norsk Semantisk Instruksjonsmotor',
  };
}
