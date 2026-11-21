// The kernel theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in kernel.settings.json and the generated kernel.settings.ts;
// change them with `astryx experimental theme editor set kernel ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {kernelSettings} from './kernel.settings';

export const kernelTheme = defineTheme({
  extends: kernelSettings,
  name: 'kernel',
});
