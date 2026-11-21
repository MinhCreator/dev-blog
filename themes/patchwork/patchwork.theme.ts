// The patchwork theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in patchwork.settings.json and the generated patchwork.settings.ts;
// change them with `astryx experimental theme editor set patchwork ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {patchworkSettings} from './patchwork.settings';

export const patchworkTheme = defineTheme({
  extends: patchworkSettings,
  name: 'patchwork',
});
