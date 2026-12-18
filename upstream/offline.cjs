// Local esbuild adapter for the silent desktop pet. Keep the upstream files untouched.
const path = require('node:path');
const src = path.resolve(__dirname, '../KuroCat/src');

module.exports = {
  name: 'shutiao-offline',
  setup(build) {
    build.onLoad({filter: /[/\\](audio|i18n)\.ts$/}, args => {
      if (path.dirname(args.path) !== src) return;
      if (args.path === path.join(src, 'i18n.ts')) {
        return { contents: `export function t(key) {
          return key.startsWith('privacy.keys_hidden') ? '已隐藏按键' : key;
        }` };
      }
      return { contents: `
        export const catAudio = {
          setPurrIntensity() {}, playTreatLick() {}, playTreatFinish() {},
          playTreatSwat() {}, playSoftLand() {}, playDizzy() {},
          playBoopSneeze() {}, playLampPullClick() {},
          playTailFlick(_, onStart) { onStart?.() }
        };
        export function sampleTailYowlMouth() { return {open:0, width:1} }
      ` };
    });
    // These pictures are lazy-loaded only when a different character is selected.
    build.onResolve({filter: /^\.\/assets\/dafeiyu\/.*\.webp$/}, args => {
      if (args.importer === path.join(src, 'dafeiyuRenderer.ts')) {
        return {path: 'unused-costume', namespace: 'shutiao-offline'};
      }
    });
    build.onLoad({filter: /.*/, namespace: 'shutiao-offline'}, () => ({
      contents: "export default '';"
    }));
  }
};
