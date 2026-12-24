import { Phone } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
}

const EmptyState = ({ title, description, icon }: EmptyStateProps) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-8 bg-secondary/50 rounded-xl border border-border">
      <div className="w-14 h-14 rounded-xl bg-background flex items-center justify-center mb-4 border border-border">
        {icon || <Phone className="w-6 h-6 text-muted-foreground" />}
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground text-center max-w-sm">{description}</p>
    </div>
  );
};

export default EmptyState;