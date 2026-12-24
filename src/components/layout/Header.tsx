import AcmevoiceLogo from '@/assets/AcmevoiceLogo.png';

const Header = () => {
  return (
    <header className="border-b border-border bg-card">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src={AcmevoiceLogo} 
              alt="Acmevoice.ai" 
              className="h-10 w-auto"
            />
          </div>
          <nav className="flex items-center gap-6">
            <span className="text-sm font-medium text-foreground">
              Batch Calling
            </span>
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;