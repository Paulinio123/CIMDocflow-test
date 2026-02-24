import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GuideScreenshot } from "./GuideScreenshot";
import { DocumentationFooter } from "./DocumentationFooter";


export const UserGuideContent = () => {
  return (
    <div className="space-y-8">
      {/* Table of Contents */}
      <Card className="page-break-after">
        <CardHeader>
          <CardTitle>Inhoudsopgave</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal list-inside space-y-2">
            <li><a href="#overzicht" className="text-primary hover:underline">Overzicht</a></li>
            <li><a href="#authenticatie" className="text-primary hover:underline">Authenticatie & Inloggen</a></li>
            <li><a href="#dashboard" className="text-primary hover:underline">Dashboard</a></li>
            <li><a href="#taken" className="text-primary hover:underline">Mijn Taken</a></li>
            <li><a href="#documenten" className="text-primary hover:underline">Documenten Uploaden</a></li>
            <li><a href="#workflows" className="text-primary hover:underline">Workflow Management</a></li>
            <li><a href="#tips" className="text-primary hover:underline">Tips & Trucs</a></li>
          </ol>
        </CardContent>
      </Card>

      {/* Section 1: Overzicht */}
      <section id="overzicht" className="page-break-before">
        <h2 className="text-3xl font-bold mb-4">1. Overzicht</h2>
        <Card>
          <CardHeader>
            <CardTitle>Wat is Document Workflow Management?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>
              Dit is een webapplicatie voor het geautomatiseerd beheren en goedkeuren van documenten 
              binnen uw organisatie. Het systeem helpt bij het stroomlijnen van goedkeuringsprocessen 
              voor facturen, offertes, contracten en andere bedrijfsdocumenten.
            </p>
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-semibold mb-2">Hoofdfuncties:</h4>
              <ul className="list-disc list-inside space-y-1">
                <li>Automatische document routing op basis van regels</li>
                <li>Multi-level goedkeuringsprocessen</li>
                <li>Afdeling-gebaseerde taak toewijzing</li>
                <li>Real-time status tracking</li>
                <li>Audit trail en historie</li>
                <li>E-mail notificaties</li>
                <li>Analytics en rapportage</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 2: Authenticatie */}
      <section id="authenticatie" className="page-break-before">
        <h2 className="text-3xl font-bold mb-4">2. Authenticatie & Inloggen</h2>
        
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Inloggen</CardTitle>
            <CardDescription>Scherm: /auth</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <GuideScreenshot
              src="/images/user-guide/screenshot-auth.png"
              alt="Login Scherm"
              caption="Login formulier met velden voor E-mail en Wachtwoord"
            />
            <div>
              <h4 className="font-semibold mb-2">Stappen om in te loggen:</h4>
              <ol className="list-decimal list-inside space-y-2">
                <li>Ga naar de applicatie URL</li>
                <li>Voer uw e-mailadres in</li>
                <li>Voer uw wachtwoord in</li>
                <li>Klik op "Sign In"</li>
              </ol>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 3: Dashboard */}
      <section id="dashboard" className="page-break-before">
        <h2 className="text-3xl font-bold mb-4">3. Dashboard</h2>
        
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Dashboard Overzicht</CardTitle>
            <CardDescription>Scherm: / (hoofdpagina)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <GuideScreenshot
              src="/images/user-guide/screenshot-dashboard.png"
              alt="Dashboard Overzicht"
              caption="Dashboard toont statistieken, recente activiteiten en snelle acties"
              annotations={[
                { x: 25, y: 15, number: 1 }, // Statistieken cards
                { x: 50, y: 45, number: 2 }, // My Tasks tabel
                { x: 70, y: 75, number: 3 }, // Action cards
              ]}
            />
            
            <div>
              <h4 className="font-semibold mb-2">Dashboard Elementen:</h4>
              <div className="space-y-3">
                <div className="bg-muted p-3 rounded">
                  <strong>Statistieken Kaarten:</strong>
                  <ul className="list-disc list-inside mt-1">
                    <li><strong>Active Workflows:</strong> Aantal lopende workflows</li>
                    <li><strong>Pending Tasks:</strong> Taken die wachten op uw actie</li>
                    <li><strong>Completed Today:</strong> Vandaag afgeronde taken</li>
                    <li><strong>My Departments:</strong> Aantal afdelingen waar u lid van bent</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 4: Mijn Taken */}
      <section id="taken" className="page-break-before">
        <h2 className="text-3xl font-bold mb-4">4. Mijn Taken</h2>
        
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Taken Overzicht</CardTitle>
            <CardDescription>Toegankelijk via Dashboard → My Tasks tab</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <GuideScreenshot
              src="/images/user-guide/screenshot-my-tasks.png"
              alt="Taken Lijst"
              caption="Tabel met al uw toegewezen taken, inclusief documentnaam, status, workflow en datum"
              annotations={[
                { x: 15, y: 25, number: 1 }, // Checkbox voor bulk selectie
                { x: 45, y: 30, number: 2 }, // Taken lijst met statussen
                { x: 75, y: 45, number: 3 }, // Detail panel en action buttons
              ]}
            />

            <div>
              <h4 className="font-semibold mb-2">Status Badges:</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="px-3 py-1 bg-yellow-500/20 text-yellow-700 rounded text-sm">Pending</div>
                  <span>Wacht op uw actie</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="px-3 py-1 bg-green-500/20 text-green-700 rounded text-sm">Approved</div>
                  <span>Door u goedgekeurd</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="px-3 py-1 bg-red-500/20 text-red-700 rounded text-sm">Declined</div>
                  <span>Door u afgewezen</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 5: Documenten */}
      <section id="documenten" className="page-break-before">
        <h2 className="text-3xl font-bold mb-4">5. Documenten Uploaden</h2>
        
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Document Upload</CardTitle>
            <CardDescription>Scherm: /documents</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <GuideScreenshot
              src="/images/user-guide/screenshot-documents.png"
              alt="Document Upload Scherm"
              caption="Upload interface voor PDF en XML documenten"
              annotations={[
                { x: 30, y: 20, number: 1 }, // Workflow selectie dropdown
                { x: 50, y: 50, number: 2 }, // Upload zone (drag & drop)
                { x: 50, y: 75, number: 3 }, // Upload button
              ]}
            />

            <div>
              <h4 className="font-semibold mb-2">Upload Proces:</h4>
              <ol className="list-decimal list-inside space-y-2">
                <li>Ga naar het Documents scherm</li>
                <li>Selecteer de workflow waarin het document moet worden verwerkt</li>
                <li>Upload uw PDF of XML bestand</li>
                <li>Klik op "Upload"</li>
                <li>Wacht op bevestiging</li>
              </ol>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 6: Workflows */}
      <section id="workflows" className="page-break-before">
        <h2 className="text-3xl font-bold mb-4">6. Workflow Management</h2>
        
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Workflow Designer</CardTitle>
            <CardDescription>Scherm: /workflows (alleen voor administrators)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <GuideScreenshot
              src="/images/user-guide/screenshot-workflows.png"
              alt="Workflow Designer"
              caption="Visuele workflow editor met drag-and-drop functionaliteit"
              annotations={[
                { x: 20, y: 30, number: 1 }, // Start node
                { x: 40, y: 30, number: 2 }, // Department node
                { x: 60, y: 30, number: 3 }, // Advice node
                { x: 80, y: 30, number: 4 }, // End node
              ]}
            />

            <div>
              <h4 className="font-semibold mb-2">Workflow Elementen:</h4>
              <ul className="list-disc list-inside space-y-1">
                <li><strong>Start Node:</strong> Begin van de workflow</li>
                <li><strong>Department Node:</strong> Toewijzing aan afdeling</li>
                <li><strong>Advice Node:</strong> Expert advies stap</li>
                <li><strong>End Node:</strong> Einde van de workflow</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 7: Tips */}
      <section id="tips" className="page-break-before">
        <h2 className="text-3xl font-bold mb-4">7. Tips & Trucs</h2>
        
        <Card>
          <CardHeader>
            <CardTitle>Handige Tips</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="border-l-4 border-primary pl-3">
              <strong>Snelle Navigatie:</strong> Gebruik de sidebar om snel tussen pagina's te wisselen
            </div>
            <div className="border-l-4 border-primary pl-3">
              <strong>Taak Filters:</strong> Filter taken op status om prioriteiten te stellen
            </div>
            <div className="border-l-4 border-primary pl-3">
              <strong>Dashboard:</strong> Check het dashboard dagelijks voor nieuwe taken
            </div>
            <div className="border-l-4 border-primary pl-3">
              <strong>Opmerkingen:</strong> Voeg altijd duidelijke opmerkingen toe bij acties
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Footer with Logo and Company Info */}
      <DocumentationFooter />
    </div>
  );
};
