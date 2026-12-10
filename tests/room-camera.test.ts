import test from 'node:test';
import assert from 'node:assert/strict';
import { RoomCameraSession, cameraErrorMessage, scaledRoomPhotoSize } from '../src/services/roomCamera';

function fakeStream() {
  let stops = 0;
  const stream = { getTracks: () => [{ stop: () => { stops++; } }] } as unknown as MediaStream;
  return { stream, stops: () => stops };
}

test('kamerastrøm bruker bakre kamera om mulig og stoppes ved lukking', async () => {
  const session = new RoomCameraSession();
  const fake = fakeStream();
  let constraints: MediaStreamConstraints | undefined;
  const devices = { getUserMedia: async (value?: MediaStreamConstraints) => { constraints = value; return fake.stream; } };
  assert.equal(await session.start(devices), fake.stream);
  assert.deepEqual(constraints, { video: { facingMode: { ideal: 'environment' } }, audio: false });
  session.stop();
  session.stop();
  assert.equal(fake.stops(), 1);
});

test('kameratilgang som innvilges etter avbrudd stoppes umiddelbart', async () => {
  const session = new RoomCameraSession();
  const fake = fakeStream();
  let resolve!: (stream: MediaStream) => void;
  const pending = session.start({ getUserMedia: () => new Promise<MediaStream>(r => { resolve = r; }) });
  session.stop();
  resolve(fake.stream);
  assert.equal(await pending, null);
  assert.equal(fake.stops(), 1);
});

test('kamerabilder skaleres proporsjonalt og feil gir veiledning', () => {
  assert.deepEqual(scaledRoomPhotoSize(4000, 3000), { width: 1152, height: 864 });
  assert.deepEqual(scaledRoomPhotoSize(500, 1000), { width: 500, height: 1000 });
  assert.throws(() => scaledRoomPhotoSize(0, 100));
  assert.match(cameraErrorMessage({ name: 'NotAllowedError' }), /avslått/);
  assert.match(cameraErrorMessage({ name: 'NotFoundError' }), /kamera/);
});
