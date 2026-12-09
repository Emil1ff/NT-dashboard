'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';

export type SharedTranslationKey =
  | `forms.demo.${string}`
  | 'forms.action.reset'
  | 'breadcrumb.label'
  | 'carousel.label'
  | 'carousel.next'
  | 'carousel.previous'
  | 'carousel.slide'
  | 'command.palette'
  | 'command.search'
  | 'confirmation.description'
  | 'confirmation.title'
  | 'form.hexValue'
  | 'form.pickDate'
  | 'form.pickDateRange'
  | 'form.tagsPlaceholder'
  | 'common.add'
  | 'common.cancel'
  | 'common.clear'
  | 'common.close'
  | 'common.continue'
  | 'common.error'
  | 'common.loading'
  | 'common.more'
  | 'common.next'
  | 'common.noResults'
  | 'common.previous'
  | 'common.remove'
  | 'common.search'
  | 'common.select'
  | 'common.showInformation'
  | 'common.tryAgain'
  | 'infobar.mobileDescription'
  | 'infobar.title'
  | 'infobar.toggle'
  | 'kanban.accessibility.cancelled'
  | 'kanban.accessibility.column'
  | 'kanban.accessibility.dropped'
  | 'kanban.accessibility.droppedIn'
  | 'kanban.accessibility.instructions'
  | 'kanban.accessibility.item'
  | 'kanban.accessibility.moved'
  | 'kanban.accessibility.movedIn'
  | 'kanban.accessibility.pickedUp'
  | 'message.scrollEnd'
  | 'message.scrollStart'
  | 'pagination.label'
  | 'pagination.more'
  | 'pagination.next'
  | 'pagination.previous'
  | 'sidebar.mobileDescription'
  | 'sidebar.resize'
  | 'sidebar.title'
  | 'sidebar.toggle'
  | 'table.asc'
  | 'table.clearFilter'
  | 'table.clearNamedFilter'
  | 'table.clearFilters'
  | 'table.columns'
  | 'table.desc'
  | 'table.empty.noData.description'
  | 'table.empty.noData.title'
  | 'table.empty.noResults.description'
  | 'table.empty.noResults.title'
  | 'table.firstPage'
  | 'table.filter'
  | 'table.from'
  | 'table.hide'
  | 'table.lastPage'
  | 'table.loading'
  | 'table.nextPage'
  | 'table.noColumns'
  | 'table.noResults'
  | 'table.notShown'
  | 'table.pageOf'
  | 'table.previousPage'
  | 'table.reset'
  | 'table.rowsPerPage'
  | 'table.searchColumns'
  | 'table.selectDate'
  | 'table.selectDateRange'
  | 'table.selectedCount'
  | 'table.slider'
  | 'table.to'
  | 'table.view'
  | 'table.viewColumns'
  | 'theme.list'
  | 'theme.lightGreen'
  | 'theme.notebook'
  | 'theme.caspian'
  | 'theme.copper'
  | 'theme.graphite'
  | 'theme.select'
  | 'theme.toggle'
  | 'upload.dragOrClick'
  | 'upload.dropHere'
  | 'upload.failed'
  | 'upload.file'
  | 'upload.fileRejected'
  | 'upload.limitMultiple'
  | 'upload.limitMultipleUnlimited'
  | 'upload.limitSingle'
  | 'upload.rejected'
  | 'upload.remove'
  | 'upload.tooMany'
  | 'upload.uploaded'
  | 'upload.uploadFiles'
  | 'upload.uploading';

export type SharedPluralTranslationKey = 'table.selected';

type TranslationValues = Record<string, string | number>;

interface SharedI18nContextValue {
  locale: string;
  t: (key: SharedTranslationKey, values?: TranslationValues) => string;
  tp: (key: SharedPluralTranslationKey, count: number, values?: TranslationValues) => string;
}

interface SharedI18nProviderProps extends SharedI18nContextValue {
  children: ReactNode;
}

const fallbackMessages: Partial<Record<SharedTranslationKey, string>> = {
  'breadcrumb.label': 'Breadcrumb',
  'carousel.label': 'Carousel',
  'carousel.next': 'Next slide',
  'carousel.previous': 'Previous slide',
  'carousel.slide': 'Slide',
  'command.palette': 'Command palette',
  'command.search': 'Search for a command to run...',
  'confirmation.description': 'This action cannot be undone.',
  'confirmation.title': 'Are you sure?',
  'form.hexValue': '{label} hex value',
  'form.pickDate': 'Pick a date',
  'form.pickDateRange': 'Pick a date range',
  'form.tagsPlaceholder': 'Type and press Enter...',
  'forms.action.reset': 'Reset',
  'common.add': 'Add',
  'common.cancel': 'Cancel',
  'common.clear': 'Clear',
  'common.close': 'Close',
  'common.continue': 'Continue',
  'common.error': 'Error',
  'common.loading': 'Loading',
  'common.more': 'More',
  'common.next': 'Next',
  'common.noResults': 'No results found.',
  'common.previous': 'Previous',
  'common.remove': 'Remove',
  'common.search': 'Search...',
  'common.select': 'Select',
  'common.showInformation': 'Show information',
  'common.tryAgain': 'Try again',
  'infobar.mobileDescription': 'Displays the mobile information panel.',
  'infobar.title': 'Information panel',
  'infobar.toggle': 'Toggle information panel',
  'kanban.accessibility.cancelled': 'Dragging was cancelled. {itemType} was dropped.',
  'kanban.accessibility.column': 'Column',
  'kanban.accessibility.dropped': '{itemType} was dropped at position {position} of {total}.',
  'kanban.accessibility.droppedIn':
    '{itemType} was dropped at position {position} of {total} in {column}.',
  'kanban.accessibility.instructions':
    'To pick up a kanban item or column, press Space or Enter. While dragging, use the arrow keys to move it. Press Space or Enter again to drop it in its new position, or press Escape to cancel.',
  'kanban.accessibility.item': 'Item',
  'kanban.accessibility.moved': '{itemType} is now at position {position} of {total}.',
  'kanban.accessibility.movedIn':
    '{itemType} is now at position {position} of {total} in {column}.',
  'kanban.accessibility.pickedUp': 'Picked up {itemType} at position {position} of {total}.',
  'message.scrollEnd': 'Scroll to end',
  'message.scrollStart': 'Scroll to start',
  'pagination.label': 'Pagination',
  'pagination.more': 'More pages',
  'pagination.next': 'Next page',
  'pagination.previous': 'Previous page',
  'sidebar.mobileDescription': 'Displays the mobile sidebar.',
  'sidebar.resize': 'Resize sidebar',
  'sidebar.title': 'Sidebar',
  'sidebar.toggle': 'Toggle sidebar',
  'table.asc': 'Ascending',
  'table.clearFilter': 'Clear filter',
  'table.clearNamedFilter': 'Clear {title} filter',
  'table.clearFilters': 'Clear filters',
  'table.columns': 'Columns',
  'table.desc': 'Descending',
  'table.empty.noData.description': 'New records will appear here as soon as data is added.',
  'table.empty.noData.title': 'No data yet',
  'table.empty.noResults.description':
    'Try changing the search text or clearing the active filters.',
  'table.empty.noResults.title': 'No matching results',
  'table.firstPage': 'Go to first page',
  'table.filter': '{title} filter',
  'table.from': 'From',
  'table.hide': 'Hide',
  'table.lastPage': 'Go to last page',
  'table.loading': 'Loading table...',
  'table.nextPage': 'Go to next page',
  'table.noColumns': 'No columns found.',
  'table.noResults': 'No results found.',
  'table.notShown': '{count} not shown',
  'table.pageOf': 'Page {page} of {total}',
  'table.previousPage': 'Go to previous page',
  'table.reset': 'Reset',
  'table.rowsPerPage': 'Rows per page',
  'table.searchColumns': 'Search columns...',
  'table.selectDate': 'Select date',
  'table.selectDateRange': 'Select date range',
  'table.selectedCount': '{count} selected',
  'table.slider': '{title} slider',
  'table.to': 'To',
  'table.view': 'View',
  'table.viewColumns': 'View columns',
  'theme.list': 'Themes',
  'theme.lightGreen': 'Light Green',
  'theme.notebook': 'Notebook',
  'theme.caspian': 'Caspian',
  'theme.copper': 'Copper',
  'theme.graphite': 'Graphite',
  'theme.select': 'Select a theme',
  'theme.toggle': 'Toggle theme',
  'upload.dragOrClick': 'Drag and drop files here, or click to select files',
  'upload.dropHere': 'Drop the files here',
  'upload.failed': 'Upload failed',
  'upload.file': 'File',
  'upload.fileRejected': 'File {name} was rejected',
  'upload.limitMultiple': 'You can upload up to {count} files ({size} each)',
  'upload.limitMultipleUnlimited': 'You can upload multiple files ({size} each)',
  'upload.limitSingle': 'You can upload one file up to {size}',
  'upload.rejected': 'Some files were rejected',
  'upload.remove': 'Remove file',
  'upload.tooMany': 'You can only upload up to {count} files',
  'upload.uploaded': 'Files uploaded successfully',
  'upload.uploadFiles': 'Upload files',
  'upload.uploading': 'Uploading files...'
};

function interpolate(template: string, values?: TranslationValues): string {
  if (!values) return template;
  return Object.entries(values).reduce(
    (result, [name, value]) => result.replaceAll(`{${name}}`, String(value)),
    template
  );
}

const fallbackValue: SharedI18nContextValue = {
  locale: 'en-US',
  t: (key, values) => interpolate(fallbackMessages[key] ?? key, values),
  tp: (_key, count) => `${count} ${count === 1 ? 'row' : 'rows'} selected`
};

const SharedI18nContext = createContext<SharedI18nContextValue>(fallbackValue);

export function SharedI18nProvider({ children, locale, t, tp }: SharedI18nProviderProps) {
  const value = useMemo(() => ({ locale, t, tp }), [locale, t, tp]);
  return <SharedI18nContext.Provider value={value}>{children}</SharedI18nContext.Provider>;
}

export function useSharedI18n(): SharedI18nContextValue {
  return useContext(SharedI18nContext);
}
