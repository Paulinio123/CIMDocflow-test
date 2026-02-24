import { LayoutDashboard, ListTodo, MessageSquare, ChevronRight, ChevronLeft, Menu } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Badge as UIBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
interface DashboardSidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  pendingAdviceCount: number;
}

export function DashboardSidebar({ activeTab, setActiveTab, pendingAdviceCount }: DashboardSidebarProps) {
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";

  const menuItems = [
    { 
      id: "dashboard", 
      title: "Dashboard", 
      icon: LayoutDashboard,
      description: "Overview & stats",
      color: "from-blue-500 to-cyan-500"
    },
    { 
      id: "my-tasks", 
      title: "My Tasks", 
      icon: ListTodo,
      description: "Pending approvals",
      color: "from-orange-500 to-amber-500"
    },
    { 
      id: "advice", 
      title: "Advice", 
      icon: MessageSquare, 
      badge: pendingAdviceCount,
      description: "Advice requests",
      color: "from-purple-500 to-pink-500"
    },
  ];

  return (
    <>
      {/* Desktop toggle button - fixed position, adjusts based on sidebar state */}
      <Button
        variant="outline"
        size="icon"
        onClick={toggleSidebar}
        className={cn(
          "fixed top-4 z-50 h-7 w-7 rounded-full border-2 bg-background shadow-lg",
          "hover:bg-accent hover:scale-105 transition-all duration-300",
          "items-center justify-center",
          "hidden md:flex",
          isCollapsed ? "left-[4rem]" : "left-[15.5rem]"
        )}
      >
        {isCollapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </Button>

      {/* Mobile menu trigger - always visible on mobile */}
      <Button
        variant="outline"
        size="icon"
        onClick={toggleSidebar}
        className={cn(
          "fixed top-4 left-4 z-50 h-10 w-10 rounded-lg border-2 bg-background shadow-lg",
          "hover:bg-accent transition-all duration-300",
          "flex items-center justify-center",
          "md:hidden"
        )}
      >
        <Menu className="h-5 w-5" />
      </Button>

      <Sidebar collapsible="icon" className="border-r border-sidebar-border/50 bg-sidebar">
        <SidebarHeader className={cn(
          "border-b border-sidebar-border/30",
          isCollapsed ? "p-2" : "p-4"
        )}>
          <div className={cn(
            "flex items-center gap-3 transition-all duration-300",
            isCollapsed && "justify-center"
          )}>
            <div className={cn(
              "rounded-lg bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/20",
              isCollapsed ? "h-8 w-8" : "h-8 w-8"
            )}>
              <LayoutDashboard className="h-4 w-4 text-primary-foreground" />
            </div>
            {!isCollapsed && (
              <div className="animate-fade-in">
                <h2 className="font-bold text-sm text-sidebar-foreground">DocFlow</h2>
                <p className="text-[10px] text-muted-foreground">Workflow Manager</p>
              </div>
            )}
          </div>
        </SidebarHeader>
        
        <SidebarContent className={cn(
          "py-4",
          isCollapsed ? "px-1" : "px-2"
        )}>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu className={cn(
                isCollapsed ? "space-y-2" : "space-y-1"
              )}>
                {menuItems.map((item, index) => {
                  const isActive = activeTab === item.id;
                  return (
                    <SidebarMenuItem 
                      key={item.id}
                      className="animate-fade-in"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <SidebarMenuButton
                        onClick={() => setActiveTab(item.id)}
                        isActive={isActive}
                        tooltip={item.title}
                        className={cn(
                          "relative group/item h-auto transition-all duration-200",
                          "hover:bg-sidebar-accent/80",
                          isActive && "bg-sidebar-accent shadow-sm",
                          isCollapsed ? "py-2 px-2 justify-center" : "py-3 px-3"
                        )}
                      >
                        <div className={cn(
                          "flex items-center gap-3 w-full",
                          isCollapsed && "justify-center"
                        )}>
                          <div className={cn(
                            "relative flex items-center justify-center rounded-lg transition-all duration-200",
                            isCollapsed ? "p-1.5" : "p-2",
                            isActive 
                              ? `bg-gradient-to-br ${item.color} shadow-lg` 
                              : "bg-muted/50 group-hover/item:bg-muted"
                          )}>
                            <item.icon className={cn(
                              "transition-transform duration-200",
                              isCollapsed ? "h-5 w-5" : "h-4 w-4",
                              isActive ? "text-white" : "text-muted-foreground group-hover/item:text-foreground",
                              "group-hover/item:scale-110"
                            )} />
                            {item.badge && item.badge > 0 && (
                              <UIBadge 
                                variant="destructive" 
                                className={cn(
                                  "absolute flex items-center justify-center p-0 text-[9px] font-bold animate-scale-in shadow-md",
                                  isCollapsed 
                                    ? "-top-2 -right-2 h-4 min-w-4 px-1" 
                                    : "-top-1.5 -right-1.5 h-4 min-w-4 px-1"
                                )}
                              >
                                {item.badge}
                              </UIBadge>
                            )}
                          </div>
                          
                          {!isCollapsed && (
                            <div className="flex-1 text-left animate-fade-in">
                              <p className={cn(
                                "text-sm font-medium transition-colors",
                                isActive ? "text-foreground" : "text-muted-foreground group-hover/item:text-foreground"
                              )}>
                                {item.title}
                              </p>
                              <p className="text-[10px] text-muted-foreground/70 truncate">
                                {item.description}
                              </p>
                            </div>
                          )}
                          
                          {!isCollapsed && (
                            <ChevronRight className={cn(
                              "h-4 w-4 text-muted-foreground/50 transition-all duration-200",
                              isActive && "text-primary rotate-90",
                              "group-hover/item:translate-x-0.5"
                            )} />
                          )}
                        </div>
                        
                        {/* Active indicator line */}
                        {isActive && (
                          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-gradient-to-b from-primary to-primary/60 rounded-r-full animate-scale-in" />
                        )}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        
        <SidebarFooter className="p-3 border-t border-sidebar-border/30">
          {!isCollapsed && (
            <div className="text-[10px] text-muted-foreground/60 text-center animate-fade-in">
              Press <kbd className="px-1.5 py-0.5 bg-muted rounded text-[9px] font-mono">⌘B</kbd> to toggle
            </div>
          )}
        </SidebarFooter>
      </Sidebar>
    </>
  );
}
