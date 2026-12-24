import AcmevoiceLogo from '@/assets/AcmevoiceLogo.png';

const Footer = () => {
  return (
    <footer className="border-t border-border bg-card mt-auto">
      <div className="container mx-auto px-6 py-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img 
              src={AcmevoiceLogo} 
              alt="Acmevoice.ai" 
              className="h-8 w-auto opacity-80"
            />
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Acmevoice.ai. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;