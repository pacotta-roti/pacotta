import { cn } from '@/lib/utils';

export interface AdminTableColumn {
    key: string;
    label: string;
    sortable?: boolean;
}

export interface AdminTableProps<T extends Record<string, unknown>> {
    columns: AdminTableColumn[];
    data: T[];
    className?: string;
    emptyMessage?: string;
    rowActions?: (item: T) => React.ReactNode;
}

function renderTableHeader(columns: AdminTableColumn[]) {
    return (
        <thead className="bg-[#F9FAFB] dark:bg-[#111827]">
            <tr>
                {columns.map((column) => (
                    <th
                        key={column.key}
                        className={cn(
                            'border-b border-[#E5E7EB] px-4 py-3 font-medium text-[#6B7280] dark:border-[#374151] dark:text-[#9CA3AF]',
                            column.sortable ? 'cursor-pointer' : '',
                        )}
                    >
                        {column.label}
                    </th>
                ))}
            </tr>
        </thead>
    );
}

export function AdminTable<T extends Record<string, unknown>>({
    columns,
    data,
    className,
    emptyMessage = 'Data tidak tersedia',
    rowActions,
    ...props
}: AdminTableProps<T>) {
    const hasActions = rowActions !== undefined;
    const colSpan = columns.length + (hasActions ? 1 : 0);

    return (
        <div
            className={cn(
                'rounded-xl border border-[#D4C3B3] bg-[#FFFFFF] dark:border-[#374151] dark:bg-[#1F2937]',
                className,
            )}
            {...props}
        >
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    {renderTableHeader(columns)}
                    <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#374151]">
                        {data.length > 0 ? (
                            data.map((item) => {
                                return (
                                    <tr
                                        key={String(item.id)}
                                        className="hover:bg-[#F3F4F6] dark:hover:bg-[#374151]"
                                    >
                                        {columns.map((column) => (
                                            <td
                                                key={column.key}
                                                className="border-b border-[#E5E7EB] px-4 py-4 text-[#111827] dark:border-[#374151] dark:text-[#E5E7EB]"
                                            >
                                                {String(item[column.key])}
                                            </td>
                                        ))}
                                        {hasActions && (
                                            <td className="border-b border-[#E5E7EB] px-4 py-4 dark:border-[#374151]">
                                                {rowActions!(item)}
                                            </td>
                                        )}
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td
                                    colSpan={colSpan}
                                    className="px-4 py-8 text-center text-[#6B7280] dark:text-[#9CA3AF]"
                                >
                                    {emptyMessage}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
