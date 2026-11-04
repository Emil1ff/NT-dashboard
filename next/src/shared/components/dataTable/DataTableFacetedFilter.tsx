'use client';

import type * as React from 'react';

import { type Column, type RowData, Subscribe } from '@tanstack/react-table';

import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { FilterOption } from '@shared/lib/dataTableTypes';

import { Button } from '@shared/components/ui/Button';
import { useDirection } from '@shared/components/ui/Direction';
import {
  Faceted,
  FacetedBadge,
  FacetedBadgeList,
  FacetedClear,
  FacetedContent,
  FacetedEmpty,
  FacetedGroup,
  FacetedInput,
  FacetedItem,
  FacetedItemIndicator,
  FacetedList,
  FacetedTrigger,
  FacetedValue
} from '@shared/components/ui/Faceted';
import { Separator } from '@shared/components/ui/Separator';
import { IconCircleX, IconCirclePlus } from '@tabler/icons-react';
import { useSharedI18n } from '@shared/components/i18n/SharedI18nProvider';

interface DataTableFacetedFilterProps<TData extends RowData, TValue> {
  column?: Column<DataTableFeatures, TData, TValue>;
  title?: string;
  options: FilterOption[];
  multiple?: boolean;
}

export function DataTableFacetedFilter<TData extends RowData, TValue>({
  column,
  ...props
}: DataTableFacetedFilterProps<TData, TValue>) {
  if (!column) {
    return <DataTableFacetedFilterContent column={column} {...props} />;
  }

  return (
    <Subscribe source={column.table.atoms.columnFilters} selector={() => column.getFilterValue()}>
      {(filterValue) => (
        <DataTableFacetedFilterContent column={column} columnFilterValue={filterValue} {...props} />
      )}
    </Subscribe>
  );
}

interface DataTableFacetedFilterContentProps<
  TData extends RowData,
  TValue
> extends DataTableFacetedFilterProps<TData, TValue> {
  columnFilterValue?: unknown;
}

function DataTableFacetedFilterContent<TData extends RowData, TValue>({
  column,
  title = column?.columnDef.meta?.label ?? column?.id,
  options,
  multiple = false,
  columnFilterValue
}: DataTableFacetedFilterContentProps<TData, TValue>) {
  const dir = useDirection();
  const { locale, t } = useSharedI18n();
  const selectedValues = Array.isArray(columnFilterValue)
    ? columnFilterValue.filter((value): value is string => typeof value === 'string')
    : [];
  const hasSelection = selectedValues.length > 0;

  function onValueChange(value: string | string[] | undefined) {
    const values = Array.isArray(value) ? value : value ? [value] : [];
    column?.setFilterValue(values.length > 0 ? values : undefined);
  }

  function onReset(event?: React.MouseEvent) {
    event?.stopPropagation();
    column?.setFilterValue(undefined);
  }

  return (
    <Faceted
      value={multiple ? selectedValues : selectedValues[0]}
      onValueChange={onValueChange}
      items={options}
      multiple={multiple}
    >
      <FacetedTrigger render={<Button variant='outline' className='border-dashed' />}>
        {hasSelection ? (
          <span
            aria-hidden='true'
            className='rounded-sm opacity-70 transition-opacity hover:opacity-100'
            onClick={onReset}
          >
            <IconCircleX />
          </span>
        ) : (
          <IconCirclePlus />
        )}
        {title}
        {hasSelection && (
          <>
            <Separator
              orientation='vertical'
              className='mx-0.5 data-vertical:h-4 data-vertical:self-center'
            />
            <FacetedValue>
              {(selected) => (
                <FacetedBadgeList>
                  {selected.length > 2 ? (
                    <FacetedBadge>
                      {t('table.selectedCount', { count: selected.length })}
                    </FacetedBadge>
                  ) : (
                    selected.map((item) => (
                      <FacetedBadge key={item.value}>
                        <span className='truncate'>{item.label}</span>
                      </FacetedBadge>
                    ))
                  )}
                </FacetedBadgeList>
              )}
            </FacetedValue>
          </>
        )}
      </FacetedTrigger>
      <FacetedContent
        aria-label={t('table.filter', { title: title ?? '' })}
        dir={dir}
        className='w-50'
      >
        <FacetedInput placeholder={title} />
        <FacetedList className='max-h-full'>
          <FacetedEmpty>{t('table.noResults')}</FacetedEmpty>
          <FacetedGroup className='max-h-75 scroll-py-1 overflow-x-hidden overflow-y-auto'>
            {options.map((option) => (
              <FacetedItem key={option.value} value={option.value}>
                {option.icon && <option.icon />}
                <span className='flex-1 truncate'>{option.label}</span>
                <FacetedItemIndicator>
                  {option.count === undefined
                    ? null
                    : new Intl.NumberFormat(locale).format(option.count)}
                </FacetedItemIndicator>
              </FacetedItem>
            ))}
          </FacetedGroup>
          <FacetedClear>{t('table.clearFilters')}</FacetedClear>
        </FacetedList>
      </FacetedContent>
    </Faceted>
  );
}
