import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserGuideContent } from "./UserGuideContent";
import { FunctionScreenshotGuide } from "./FunctionScreenshotGuide";
import { DownloadOptions } from "./DownloadOptions";
import { BookOpen, Image } from "lucide-react";

export const UserDocumentation = () => {
  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Gebruikershandleiding
          </CardTitle>
          <CardDescription>
            Uitgebreide documentatie over het gebruik van CIM Docflow. 
            Download de handleiding als PDF voor offline toegang.
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Download Options */}
      <DownloadOptions />

      {/* Tabbed Guide Content */}
      <Tabs defaultValue="standard" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="standard">Standaard Handleiding</TabsTrigger>
          <TabsTrigger value="visual">
            <Image className="h-4 w-4 mr-2" />
            Visuele Function Guide
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="standard">
          <div id="user-guide-full" className="bg-background">
            <UserGuideContent />
          </div>
        </TabsContent>
        
        <TabsContent value="visual">
          <div id="function-screenshot-guide" className="bg-background">
            <FunctionScreenshotGuide />
          </div>
        </TabsContent>
      </Tabs>

      {/* Hidden render for PDF export - always present in DOM */}
      <div className="hidden">
        <div id="user-guide-full-export" className="bg-background">
          <UserGuideContent />
        </div>
        <div id="function-screenshot-guide-export" className="bg-background">
          <FunctionScreenshotGuide />
        </div>
      </div>
    </div>
  );
};
