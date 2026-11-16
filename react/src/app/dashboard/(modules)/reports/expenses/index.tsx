import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';
import { ExpenseReportPage } from '@features/analytics/reports/expenses/components/ExpenseReportPage';
import { getExpenseReport } from '@services/api/reports/expenseReportApi';

const route = '/dashboard/reports/expenses';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsExpensesPage() {
  const data = await getExpenseReport();
  return <ExpenseReportPage data={data} />;
}
