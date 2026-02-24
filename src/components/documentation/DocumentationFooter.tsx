export const DocumentationFooter = () => {
  return (
    <div className="page-break-before mt-16 pt-16 pb-16 border-t-2 border-gray-300">
      <div className="flex flex-col items-center justify-center space-y-10 text-center max-w-3xl mx-auto px-8" style={{ minHeight: '400px' }}>
        {/* Logo */}
        <div className="flex justify-center w-full mb-4">
          <img 
            src="/images/logo-cimonline-blue.jpg" 
            alt="CIM Online Logo" 
            className="h-20 w-auto object-contain"
            style={{ maxWidth: '600px' }}
          />
        </div>
        
        {/* Company Information */}
        <div className="space-y-3">
          <h3 className="text-2xl font-bold text-gray-900">KC Nederland BV</h3>
          <div className="text-base text-gray-700 space-y-1">
            <p>Minervum 7040</p>
            <p>4817 ZL Breda</p>
          </div>
          <div className="text-base space-y-1 pt-3">
            <p>
              <a 
                href="https://cimonline.eu" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-primary hover:underline font-medium"
              >
                https://cimonline.eu
              </a>
            </p>
            <p>
              <a 
                href="mailto:sales@cimonline.eu"
                className="text-primary hover:underline font-medium"
              >
                sales@cimonline.eu
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
