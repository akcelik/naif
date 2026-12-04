import { version } from '../../../naif/package.json';

/**
 * Which Naif this showcase draws, and where it lives: the bar, the title
 * page and the ketebe say it (decision K-49). The version is the library's
 * own, read from its package.json when the showcase is built.
 */
export const NAIF_VERSION: string = version;
export const NAIF_REPO = 'https://github.com/akcelik/naif';
export const NAIF_NPM = 'https://www.npmjs.com/package/@akcelik/naif';
export const NAIF_RELEASE = `${NAIF_REPO}/releases/tag/v${version}`;
export const NAIF_README = `${NAIF_REPO}/tree/main/projects/naif#readme`;
