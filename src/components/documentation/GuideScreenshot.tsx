interface GuideScreenshotProps {
  src: string;
  alt: string;
  caption?: string;
  annotations?: Array<{
    x: number; // percentage
    y: number; // percentage
    number: number;
  }>;
}

export const GuideScreenshot = ({ 
  src, 
  alt, 
  caption,
  annotations 
}: GuideScreenshotProps) => {
  return (
    <div className="border rounded-lg overflow-hidden my-4 screenshot-container">
      <div className="relative">
        <img 
          src={src} 
          alt={alt} 
          className="w-full h-auto"
        />
        {/* Annotation markers */}
        {annotations?.map((ann, idx) => (
          <div 
            key={idx}
            className="absolute bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold"
            style={{ 
              left: `${ann.x}%`, 
              top: `${ann.y}%`,
              transform: 'translate(-50%, -50%)'
            }}
          >
            {ann.number}
          </div>
        ))}
      </div>
      {caption && (
        <p className="text-sm text-muted-foreground p-3 bg-muted/50 border-t">
          {caption}
        </p>
      )}
    </div>
  );
};
