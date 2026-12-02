import {mapSource} from './map';
import {readSource} from './read';
import type {ImportSummary, MappedBundle, SourceDb} from './types';
import {validate} from './validate';

export * from './types';
export {readSource} from './read';
export {mapSource} from './map';
export {validate, hasErrors} from './validate';
export {applyBundle, previewBundle} from './apply';
export type {SqlExecutor, ImportPreview, ApplyResult, Counts} from './apply';

/** Read → map → validate in one call. */
export function loadRealbyte(db: SourceDb): {
  bundle: MappedBundle;
  summary: ImportSummary;
} {
  const src = readSource(db);
  const {bundle, issues} = mapSource(src);
  return {bundle, summary: validate(bundle, src, issues)};
}
