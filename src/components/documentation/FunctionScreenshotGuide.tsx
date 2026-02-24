import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GuideScreenshot } from "./GuideScreenshot";
import { LogIn, LayoutDashboard, ListChecks, Upload, Network } from "lucide-react";
import { DocumentationFooter } from "./DocumentationFooter";


export const FunctionScreenshotGuide = () => {
  return (
    <div className="space-y-0">
      {/* Functie 1: Login & Authenticatie */}
      <section className="page-break-after mb-8">
        <Card>
          <CardHeader className="bg-primary/5">
            <CardTitle className="text-2xl flex items-center gap-2">
              <LogIn className="h-6 w-6" />
              Functie 1: Inloggen & Authenticatie
            </CardTitle>
            <CardDescription>Veilige toegang tot het CIM Docflow systeem</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            {/* Large Screenshot */}
            <GuideScreenshot
              src="/images/user-guide/screenshot-auth.png"
              alt="Login Scherm"
              caption="Login interface met email en wachtwoord velden"
            />

            {/* Wat doet deze functie */}
            <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
              <h4 className="font-bold text-lg mb-2">🎯 Wat doet deze functie?</h4>
              <p className="text-sm">
                Authenticatie zorgt voor veilige toegang tot het systeem. Alleen geautoriseerde gebruikers 
                kunnen inloggen met hun unieke e-mailadres en wachtwoord. Het systeem beschermt gevoelige 
                documenten en workflows door toegang te beperken tot medewerkers met de juiste rechten.
              </p>
            </div>

            {/* Stap voor stap */}
            <div>
              <h4 className="font-bold text-lg mb-3">📋 Stap-voor-stap instructies</h4>
              <ol className="space-y-3">
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">1</span>
                  <div>
                    <strong>Open de applicatie</strong>
                    <p className="text-sm text-muted-foreground">Navigeer naar de CIM Docflow URL in uw browser</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">2</span>
                  <div>
                    <strong>Voer uw e-mailadres in</strong>
                    <p className="text-sm text-muted-foreground">Gebruik het e-mailadres dat door de beheerder is geregistreerd</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">3</span>
                  <div>
                    <strong>Voer uw wachtwoord in</strong>
                    <p className="text-sm text-muted-foreground">Wachtwoorden zijn hoofdlettergevoelig</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">4</span>
                  <div>
                    <strong>Klik op "Inloggen"</strong>
                    <p className="text-sm text-muted-foreground">U wordt doorgestuurd naar het dashboard bij succesvolle login</p>
                  </div>
                </li>
              </ol>
            </div>

            {/* Wachtwoord vergeten */}
            <div className="bg-muted/50 p-4 rounded-lg">
              <h4 className="font-semibold mb-2">Wachtwoord vergeten?</h4>
              <p className="text-sm text-muted-foreground">
                Klik op de "Wachtwoord vergeten?" link onder het login formulier. Voer uw e-mailadres in 
                om een reset link te ontvangen. Volg de instructies in de e-mail om een nieuw wachtwoord in te stellen.
              </p>
            </div>

            {/* Tips */}
            <div className="bg-green-50 dark:bg-green-950/30 p-4 rounded-lg border border-green-200 dark:border-green-800">
              <h4 className="font-bold text-lg mb-2">💡 Tips & Best Practices</h4>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Gebruik een sterk wachtwoord met minimaal 8 karakters, hoofdletters, cijfers en symbolen</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Log altijd uit op gedeelde computers via de "Uitloggen" knop in het gebruikersmenu</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Deel nooit uw wachtwoord met anderen, zelfs niet met collega's</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Bij problemen met inloggen, neem contact op met uw systeembeheerder</span>
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Functie 2: Dashboard Overzicht */}
      <section className="page-break-after mb-8">
        <Card>
          <CardHeader className="bg-primary/5">
            <CardTitle className="text-2xl flex items-center gap-2">
              <LayoutDashboard className="h-6 w-6" />
              Functie 2: Dashboard Overzicht
            </CardTitle>
            <CardDescription>Central hub voor alle belangrijke informatie en acties</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            {/* Large Screenshot */}
            <GuideScreenshot
              src="/images/user-guide/screenshot-dashboard.png"
              alt="Dashboard Overzicht"
              caption="Dashboard toont statistieken, recente taken en snelle acties"
              annotations={[
                { x: 25, y: 15, number: 1 },
                { x: 50, y: 45, number: 2 },
                { x: 70, y: 75, number: 3 },
              ]}
            />

            {/* Wat doet deze functie */}
            <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
              <h4 className="font-bold text-lg mb-2">🎯 Wat doet deze functie?</h4>
              <p className="text-sm">
                Het dashboard is uw centrale overzicht van alle activiteiten in CIM Docflow. Het toont 
                real-time statistieken, uw toegewezen taken, en biedt snelle toegang tot de meest gebruikte 
                functies. Dit is de eerste pagina die u ziet na het inloggen.
              </p>
            </div>

            {/* Annotaties Uitleg */}
            <div>
              <h4 className="font-bold text-lg mb-3">🔢 Genummerde elementen</h4>
              <div className="space-y-3">
                <div className="flex gap-3 items-start">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">1</span>
                  <div>
                    <strong>Statistieken Cards</strong>
                    <p className="text-sm text-muted-foreground">
                      Toont 4 belangrijke metrics: Active Workflows (lopende workflows), Pending Tasks 
                      (wachtende taken), Completed Today (vandaag afgerond), en My Departments (uw afdelingen). 
                      Deze cijfers updaten automatisch en geven een quick snapshot van de status.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">2</span>
                  <div>
                    <strong>My Tasks Tabel</strong>
                    <p className="text-sm text-muted-foreground">
                      Lijst van uw meest recente toegewezen taken. Elke taak toont de documentnaam, 
                      status (Pending/Approved/Declined), workflow naam en datum. Klik op een taak om 
                      direct naar de detail pagina te gaan.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">3</span>
                  <div>
                    <strong>Action Cards</strong>
                    <p className="text-sm text-muted-foreground">
                      Snelkoppelingen naar veelgebruikte functies zoals "Upload Document", "View All Tasks", 
                      en "Manage Workflows". Klik op een card om direct naar die pagina te navigeren.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Wanneer gebruik je dit */}
            <div className="bg-muted/50 p-4 rounded-lg">
              <h4 className="font-semibold mb-2">📅 Dagelijks gebruik</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Start elke werkdag met een blik op het dashboard</li>
                <li>• Check hoeveel pending tasks er zijn en prioriteer</li>
                <li>• Monitor de "Completed Today" metric voor productiviteit</li>
                <li>• Gebruik de action cards voor snelle navigatie</li>
              </ul>
            </div>

            {/* Tips */}
            <div className="bg-green-50 dark:bg-green-950/30 p-4 rounded-lg border border-green-200 dark:border-green-800">
              <h4 className="font-bold text-lg mb-2">💡 Tips & Best Practices</h4>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Refresh de pagina (F5) om de laatste statistieken te zien</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Focus op "Pending Tasks" - dit zijn taken die uw aandacht nodig hebben</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Gebruik keyboard shortcut: Ctrl+H om snel terug te keren naar het dashboard</span>
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Functie 3: Mijn Taken Beheren */}
      <section className="page-break-after mb-8">
        <Card>
          <CardHeader className="bg-primary/5">
            <CardTitle className="text-2xl flex items-center gap-2">
              <ListChecks className="h-6 w-6" />
              Functie 3: Mijn Taken Beheren
            </CardTitle>
            <CardDescription>Review en acteer op toegewezen document taken</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            {/* Large Screenshot */}
            <GuideScreenshot
              src="/images/user-guide/screenshot-my-tasks.png"
              alt="Taken Lijst"
              caption="Tabel met alle toegewezen taken en action buttons"
              annotations={[
                { x: 15, y: 25, number: 1 },
                { x: 45, y: 30, number: 2 },
                { x: 75, y: 45, number: 3 },
              ]}
            />

            {/* Wat doet deze functie */}
            <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
              <h4 className="font-bold text-lg mb-2">🎯 Wat doet deze functie?</h4>
              <p className="text-sm">
                De "My Tasks" pagina toont alle documenten die aan u zijn toegewezen voor review en actie. 
                U kunt documenten bekijken, goedkeuren, afwijzen, of advies vragen. Dit is de kern van 
                het document approval proces binnen CIM Docflow.
              </p>
            </div>

            {/* Annotaties Uitleg */}
            <div>
              <h4 className="font-bold text-lg mb-3">🔢 Genummerde elementen</h4>
              <div className="space-y-3">
                <div className="flex gap-3 items-start">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">1</span>
                  <div>
                    <strong>Bulk Selectie Checkbox</strong>
                    <p className="text-sm text-muted-foreground">
                      Vink meerdere taken tegelijk aan om bulk acties uit te voeren. Dit is handig wanneer 
                      u meerdere vergelijkbare documenten tegelijk wilt goedkeuren of afwijzen. Selecteer 
                      de taken en klik op de bulk action buttons bovenaan.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">2</span>
                  <div>
                    <strong>Taken Lijst met Status Badges</strong>
                    <p className="text-sm text-muted-foreground">
                      Elk document toont: naam, workflow, status badge (Pending=oranje, Approved=groen, 
                      Declined=rood), en deadline datum. Filter op status met de dropdown bovenaan de tabel. 
                      Klik op een rij om de details te openen.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">3</span>
                  <div>
                    <strong>Detail Panel & Action Buttons</strong>
                    <p className="text-sm text-muted-foreground">
                      Wanneer u een taak selecteert, opent het detail panel rechts. Hier kunt u het 
                      document bekijken, comments toevoegen, en actie ondernemen via de knoppen: 
                      Approve (goedkeuren), Decline (afwijzen), of Request Advice (expert advies vragen).
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Stap voor stap */}
            <div>
              <h4 className="font-bold text-lg mb-3">📋 Een taak afhandelen</h4>
              <ol className="space-y-3">
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">1</span>
                  <div>
                    <strong>Open het document</strong>
                    <p className="text-sm text-muted-foreground">Klik op een taak in de lijst om de details te openen</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">2</span>
                  <div>
                    <strong>Review het document</strong>
                    <p className="text-sm text-muted-foreground">Bekijk de PDF of XML inhoud in de document viewer</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">3</span>
                  <div>
                    <strong>Voeg een comment toe (optioneel)</strong>
                    <p className="text-sm text-muted-foreground">Typ uw opmerkingen in het comment veld voor toekomstige referentie</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">4</span>
                  <div>
                    <strong>Kies een actie</strong>
                    <p className="text-sm text-muted-foreground">Approve, Decline, of Request Advice - kies de juiste actie</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">5</span>
                  <div>
                    <strong>Bevestig de actie</strong>
                    <p className="text-sm text-muted-foreground">Het document gaat door naar de volgende stap in de workflow</p>
                  </div>
                </li>
              </ol>
            </div>

            {/* Status betekenissen */}
            <div className="bg-muted/50 p-4 rounded-lg">
              <h4 className="font-semibold mb-2">🏷️ Status Badges Uitleg</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded text-xs font-semibold">Pending</span>
                  <span className="text-muted-foreground">Taak wacht op uw review en actie</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-semibold">Approved</span>
                  <span className="text-muted-foreground">U heeft dit document goedgekeurd</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-semibold">Declined</span>
                  <span className="text-muted-foreground">U heeft dit document afgewezen</span>
                </div>
              </div>
            </div>

            {/* Tips */}
            <div className="bg-green-50 dark:bg-green-950/30 p-4 rounded-lg border border-green-200 dark:border-green-800">
              <h4 className="font-bold text-lg mb-2">💡 Tips & Best Practices</h4>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Gebruik "Request Advice" wanneer u onzeker bent - expert input kan helpen</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Voeg altijd een comment toe bij Decline zodat de uploader weet wat er mis is</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Gebruik bulk acties voor efficiency bij grote aantallen vergelijkbare documenten</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Check deadlines en prioriteer taken met de vroegste deadlines eerst</span>
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Functie 4: Documenten Uploaden */}
      <section className="page-break-after mb-8">
        <Card>
          <CardHeader className="bg-primary/5">
            <CardTitle className="text-2xl flex items-center gap-2">
              <Upload className="h-6 w-6" />
              Functie 4: Documenten Uploaden
            </CardTitle>
            <CardDescription>Upload PDF en XML bestanden naar de juiste workflow</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            {/* Twee manieren van toevoegen */}
            <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
              <h4 className="font-bold text-lg mb-2">🎯 Twee manieren om documenten toe te voegen</h4>
              <p className="text-sm mb-3">
                CIM Docflow ondersteunt twee methoden om documenten aan het systeem toe te voegen:
              </p>
              <div className="space-y-3">
                <div className="bg-white/50 dark:bg-gray-800/50 p-3 rounded-lg">
                  <h5 className="font-semibold mb-1">🔌 1. Automatisch via API (Primaire methode)</h5>
                  <p className="text-sm">
                    Documenten worden automatisch toegevoegd via een API-koppeling. Externe systemen sturen 
                    PDF en XML bestanden die automatisch worden verwerkt en naar de juiste workflow worden 
                    gestuurd, zonder handmatige tussenkomst.
                  </p>
                </div>
                <div className="bg-white/50 dark:bg-gray-800/50 p-3 rounded-lg">
                  <h5 className="font-semibold mb-1">📤 2. Handmatig Uploaden (Alternatieve methode)</h5>
                  <p className="text-sm">
                    Gebruikers kunnen ook handmatig documenten uploaden via de upload interface. Selecteer 
                    de juiste workflow, kies het bestand, en upload. Dit is handig voor uitzonderlijke 
                    gevallen of wanneer documenten niet via de API beschikbaar zijn.
                  </p>
                </div>
              </div>
            </div>

            {/* Wat doet deze functie */}
            <div className="bg-muted/50 p-4 rounded-lg mt-4">
              <h4 className="font-bold text-lg mb-2">⚙️ Hoe werkt het?</h4>
              <p className="text-sm text-muted-foreground">
                Ongeacht de toevoegingsmethode zorgt het systeem ervoor dat documenten:
              </p>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                <li>• Automatisch worden toegewezen aan de juiste workflow op basis van documenttype</li>
                <li>• Direct worden verdeeld over de relevante afdelingen voor review</li>
                <li>• Zichtbaar worden in de "My Tasks" lijsten van betrokken medewerkers</li>
                <li>• Voorzien worden van tracking en status updates gedurende het gehele proces</li>
              </ul>
            </div>

            {/* Proces voor beide methoden */}
            <div>
              <h4 className="font-bold text-lg mb-3">📋 Document toevoegingsproces</h4>
              
              <div className="mb-4">
                <h5 className="font-semibold mb-2 text-sm">Via API (Automatisch):</h5>
                <ol className="space-y-2">
                  <li className="flex gap-3">
                    <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">1</span>
                    <div>
                      <strong>Document ontvangst</strong>
                      <p className="text-sm text-muted-foreground">Externe systemen sturen documenten naar de CIM Docflow API</p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">2</span>
                    <div>
                      <strong>Automatische workflow toewijzing</strong>
                      <p className="text-sm text-muted-foreground">Systeem bepaalt de juiste workflow op basis van documenttype en metadata</p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">3</span>
                    <div>
                      <strong>Verdeling en notificaties</strong>
                      <p className="text-sm text-muted-foreground">Document wordt toegewezen aan reviewers en notificaties worden verstuurd</p>
                    </div>
                  </li>
                </ol>
              </div>

              <div>
                <h5 className="font-semibold mb-2 text-sm">Handmatig Uploaden:</h5>
                <ol className="space-y-2">
                  <li className="flex gap-3">
                    <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">1</span>
                    <div>
                      <strong>Selecteer de workflow</strong>
                      <p className="text-sm text-muted-foreground">Kies uit de dropdown welke workflow het document moet volgen</p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">2</span>
                    <div>
                      <strong>Selecteer het bestand</strong>
                      <p className="text-sm text-muted-foreground">Sleep het bestand naar de upload zone of klik om te browsen</p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">3</span>
                    <div>
                      <strong>Controleer en upload</strong>
                      <p className="text-sm text-muted-foreground">Verifieer het bestand en klik op "Upload" om het proces te starten</p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">4</span>
                    <div>
                      <strong>Bevestiging</strong>
                      <p className="text-sm text-muted-foreground">Na succesvolle upload wordt het document naar de workflow gestuurd</p>
                    </div>
                  </li>
                </ol>
              </div>
            </div>

            {/* Bestandsvereisten */}
            <div className="bg-muted/50 p-4 rounded-lg">
              <h4 className="font-semibold mb-2">📄 Ondersteunde Documentformaten</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <div><strong>PDF:</strong> Maximum 10MB, moet leesbaar en niet-versleuteld zijn</div>
                <div><strong>XML:</strong> Maximum 2MB, moet valide XML structuur hebben</div>
                <div><strong>Metadata:</strong> Documenttype en workflow informatie worden via de API meegegeven</div>
              </div>
            </div>

            {/* Tips */}
            <div className="bg-green-50 dark:bg-green-950/30 p-4 rounded-lg border border-green-200 dark:border-green-800">
              <h4 className="font-bold text-lg mb-2">💡 Voordelen van API-integratie</h4>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Geen handmatige uploads nodig - volledig geautomatiseerd proces</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Directe koppeling met externe systemen voor real-time documentverwerking</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Consistent proces met minder kans op fouten door menselijke tussenkomst</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Tracking en monitoring via de "Documents" pagina voor volledige transparantie</span>
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Functie 5: Workflow Designer */}
      <section className="page-break-before page-break-after mb-8">
        <Card>
          <CardHeader className="bg-primary/5">
            <CardTitle className="text-2xl flex items-center gap-2">
              <Network className="h-6 w-6" />
              Functie 5: Workflow Designer (Administrators)
            </CardTitle>
            <CardDescription>Visueel workflows ontwerpen en beheren</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            {/* Large Screenshot */}
            <GuideScreenshot
              src="/images/user-guide/screenshot-workflows.png"
              alt="Visual Workflow Builder"
              caption="Drag-and-drop workflow builder met nodes en connections"
            />

            {/* Wat doet deze functie */}
            <div className="bg-blue-50 dark:bg-blue-950/30 p-3 rounded-lg border border-blue-200 dark:border-blue-800">
              <h4 className="font-bold mb-1">🎯 Wat doet deze functie?</h4>
              <p className="text-sm">
                De Workflow Designer is een visuele tool voor administrators om document approval workflows 
                te ontwerpen. Met een drag-and-drop interface kunt u complexe routes creëren die documenten 
                door verschillende afdelingen leiden.
              </p>
            </div>

            {/* Compacte Node Types */}
            <div className="bg-muted/50 p-3 rounded-lg">
              <h4 className="font-bold mb-2">🔢 Node Types</h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <strong>Start (Groen):</strong>
                  <p className="text-muted-foreground text-xs">Entry point, één per workflow</p>
                </div>
                <div>
                  <strong>Department (Blauw):</strong>
                  <p className="text-muted-foreground text-xs">Afdeling review stap</p>
                </div>
                <div>
                  <strong>Decision (Paars):</strong>
                  <p className="text-muted-foreground text-xs">Conditionele routing</p>
                </div>
                <div>
                  <strong>End (Grijs):</strong>
                  <p className="text-muted-foreground text-xs">Workflow afsluiting</p>
                </div>
              </div>
            </div>

            {/* Compacte workflow bouwen instructies */}
            <div>
              <h4 className="font-bold mb-2">📋 Workflow bouwen in 5 stappen</h4>
              <ol className="text-sm space-y-1 list-decimal list-inside">
                <li>Klik "Create Workflow" en geef een duidelijke naam</li>
                <li>Sleep nodes van sidebar naar canvas</li>
                <li>Verbind nodes door output naar input te slepen</li>
                <li>Configureer elke node (departement, condities, etc.)</li>
                <li>Test met een document voordat u activeert</li>
              </ol>
            </div>

            {/* Voorbeelden - compact */}
            <div className="bg-muted/50 p-3 rounded-lg">
              <h4 className="font-semibold mb-2 text-sm">📊 Veelgebruikte Patterns</h4>
              <div className="space-y-2 text-xs">
                <div>
                  <strong>Serial:</strong> Start → Finance → Management → End
                </div>
                <div>
                  <strong>Parallel:</strong> Start → (Finance + Legal parallel) → Management → End
                </div>
              </div>
            </div>

            {/* Tips - compact */}
            <div className="bg-green-50 dark:bg-green-950/30 p-3 rounded-lg border border-green-200 dark:border-green-800">
              <h4 className="font-bold mb-2 text-sm">💡 Best Practices</h4>
              <ul className="space-y-1 text-xs">
                <li className="flex items-start gap-1">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Houd workflows simpel - max 5-7 stappen</span>
                </li>
                <li className="flex items-start gap-1">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Gebruik duidelijke namen zoals "Inkoop-Factuur-Approval"</span>
                </li>
                <li className="flex items-start gap-1">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Test ALTIJD met een test document</span>
                </li>
                <li className="flex items-start gap-1">
                  <span className="text-green-600 dark:text-green-400">✓</span>
                  <span>Vermijd "orphaned nodes" - alles moet connected zijn</span>
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Footer with Logo and Company Info */}
      <DocumentationFooter />
    </div>
  );
};
