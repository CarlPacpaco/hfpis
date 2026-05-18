import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const styles: Record<string, string> = {
    'Scheduled': 'bg-blue-100 text-blue-700 border-blue-200',
    'Completed': 'bg-emerald-100 text-emerald-700 border-emerald-200',
    'Abnormal': 'bg-red-100 text-red-700 border-red-200',
    'Pending': 'bg-amber-100 text-amber-700 border-amber-200',
    'Cancelled': 'bg-red-100 text-red-700 border-red-200',
    'No-show': 'bg-amber-100 text-amber-700 border-amber-200',
    'Normal': 'bg-emerald-100 text-emerald-700 border-emerald-200',
  };
  
  const defaultStyle = 'bg-secondary text-secondary-foreground border-border';
  const activeStyle = styles[status] || defaultStyle;

  return (
    <span className={cn(
      "px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider rounded border",
      activeStyle,
      className
    )}>
      {status}
    </span>
  );
}
