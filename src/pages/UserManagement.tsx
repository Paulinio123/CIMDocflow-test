import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useAdminRole } from "@/hooks/useAdminRole";
import { useCompany } from "@/hooks/useCompany";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Users, UserPlus, Building2, Mail, Calendar, Settings, Home, Shield, ShieldOff, Key, Edit, Ban, CheckCircle, XCircle, AlertTriangle, Lock, Send, MailOpen, Crown, Search, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { InviteUserDialog } from "@/components/InviteUserDialog";
import { InvitationManagement } from "@/components/InvitationManagement";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface AuthUser {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  email_confirmed_at: string | null;
  banned_until: string | null;
  user_metadata: any;
  profile: Profile | null;
  departments: UserDepartment[];
  is_active: boolean;
  is_company_admin?: boolean;
}

interface Profile {
  id: string;
  user_id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  created_at: string;
}

interface Department {
  id: string;
  name: string;
  description: string;
}

interface UserDepartment {
  id: string;
  user_id: string;
  department_id: string;
  role: string;
  assigned_at: string;
  departments: Department;
}

const UserManagement = () => {
  const { user } = useAuth();
  const { isAdmin, loading: adminLoading } = useAdminRole();
  const { companyId, isCompanyAdmin } = useCompany();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  // Allow access for Super Admins OR Company Admins
  const hasAccess = isAdmin || isCompanyAdmin;
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminActionLoading, setAdminActionLoading] = useState(false);
  const [expandedDepartments, setExpandedDepartments] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null);
  
  // Dialog states
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  
  // Selected items
  const [selectedUser, setSelectedUser] = useState<AuthUser | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedRole, setSelectedRole] = useState("member");
  const [newPassword, setNewPassword] = useState("");
  const [editFirstName, setEditFirstName] = useState("");
  const [editLastName, setEditLastName] = useState("");
  
  // Create user form
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [createFirstName, setCreateFirstName] = useState("");
  const [createLastName, setCreateLastName] = useState("");
  const [createIsCompanyAdmin, setCreateIsCompanyAdmin] = useState(false);
  const [createDepartment, setCreateDepartment] = useState("");

  useEffect(() => {
    if (!adminLoading && hasAccess) {
      fetchAllUsers();
      fetchDepartments();
    }
  }, [hasAccess, adminLoading, companyId]);

  const fetchDepartments = async () => {
    try {
      const { data, error } = await supabase
        .from('departments')
        .select('*')
        .order('name');
      
      if (error) throw error;
      setDepartments(data || []);
    } catch (error) {
      console.error('Error fetching departments:', error);
      toast({
        title: "Error",
        description: "Failed to fetch departments",
        variant: "destructive"
      });
    }
  };

  const fetchAllUsers = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke('list-all-users', {
        body: { company_id: companyId }
      });

      if (error) {
        throw new Error(error.message || 'Failed to fetch users');
      }

      setUsers(data.users || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to fetch users",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const adminAction = async (action: string, userId: string, payload?: any) => {
    try {
      setAdminActionLoading(true);
      
      const { data, error } = await supabase.functions.invoke('admin-user-management', {
        body: {
          action,
          user_id: userId,
          ...payload
        }
      });

      if (error) {
        throw new Error(error.message || 'Admin action failed');
      }

      toast({
        title: "Success",
        description: `User ${action} completed successfully`
      });

      // Refresh users list
      await fetchAllUsers();
    } catch (error) {
      console.error('Error performing admin action:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Admin action failed",
        variant: "destructive"
      });
    } finally {
      setAdminActionLoading(false);
    }
  };

  const handleCreateUser = async () => {
    if (!createEmail || !createPassword || !companyId) {
      toast({
        title: "Error",
        description: "Email en wachtwoord zijn verplicht",
        variant: "destructive"
      });
      return;
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(createEmail)) {
      toast({
        title: "Error",
        description: "Ongeldig email formaat",
        variant: "destructive"
      });
      return;
    }

    // Validate password
    if (createPassword.length < 6) {
      toast({
        title: "Error",
        description: "Wachtwoord moet minimaal 6 tekens bevatten",
        variant: "destructive"
      });
      return;
    }

    try {
      setAdminActionLoading(true);
      
      const { data, error } = await supabase.functions.invoke('admin-user-management', {
        body: {
          action: 'create_user',
          email: createEmail.trim(),
          password: createPassword,
          first_name: createFirstName.trim(),
          last_name: createLastName.trim(),
          company_id: companyId,
          department_id: createDepartment || undefined,
          is_company_admin: createIsCompanyAdmin
        }
      });

      if (error) {
        throw new Error(error.message || 'Failed to create user');
      }

      toast({
        title: "Gebruiker aangemaakt",
        description: `${createEmail} is succesvol aangemaakt${createIsCompanyAdmin ? ' als Company Admin' : ''}`
      });

      // Reset form and close dialog
      setIsCreateDialogOpen(false);
      setCreateEmail("");
      setCreatePassword("");
      setCreateFirstName("");
      setCreateLastName("");
      setCreateDepartment("");
      setCreateIsCompanyAdmin(false);
      
      // Refresh users list
      await fetchAllUsers();
    } catch (error) {
      console.error('Error creating user:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create user",
        variant: "destructive"
      });
    } finally {
      setAdminActionLoading(false);
    }
  };

  const handleToggleCompanyAdmin = async (targetUser: AuthUser) => {
    if (!companyId) return;
    
    try {
      setAdminActionLoading(true);
      
      const action = targetUser.is_company_admin ? 'remove_company_admin' : 'add_company_admin';
      
      const { data, error } = await supabase.functions.invoke('admin-user-management', {
        body: {
          action,
          user_id: targetUser.id,
          company_id: companyId
        }
      });

      if (error) {
        throw new Error(error.message || 'Failed to update company admin status');
      }

      toast({
        title: "Success",
        description: targetUser.is_company_admin 
          ? `${targetUser.email} is geen Company Admin meer`
          : `${targetUser.email} is nu Company Admin`
      });

      await fetchAllUsers();
    } catch (error) {
      console.error('Error toggling company admin:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update company admin status",
        variant: "destructive"
      });
    } finally {
      setAdminActionLoading(false);
    }
  };

  const handleDeactivateUser = (user: AuthUser) => {
    adminAction('deactivate', user.id);
  };

  const handleActivateUser = (user: AuthUser) => {
    adminAction('activate', user.id);
  };

  const handleResetPassword = () => {
    if (!selectedUser || !newPassword) return;
    
    adminAction('reset_password', selectedUser.id, { new_password: newPassword });
    setIsPasswordDialogOpen(false);
    setNewPassword("");
    setSelectedUser(null);
  };

  const handleUpdateProfile = () => {
    if (!selectedUser) return;
    
    adminAction('update_metadata', selectedUser.id, {
      metadata: {
        first_name: editFirstName,
        last_name: editLastName
      }
    });
    setIsEditDialogOpen(false);
    setEditFirstName("");
    setEditLastName("");
    setSelectedUser(null);
  };

  const assignUserToDepartment = async () => {
    if (!selectedUser || !selectedDepartment || !companyId) return;
    
    try {
      const { error } = await supabase
        .from('user_departments')
        .insert([{
          user_id: selectedUser.id,
          department_id: selectedDepartment,
          role: selectedRole,
          company_id: companyId
        }]);
      
      if (error) throw error;
      
      toast({
        title: "Success",
        description: "User assigned to department successfully"
      });
      
      setIsAssignDialogOpen(false);
      setSelectedUser(null);
      setSelectedDepartment("");
      setSelectedRole("member");
      fetchAllUsers();
    } catch (error) {
      console.error('Error assigning user:', error);
      toast({
        title: "Error",
        description: "Failed to assign user to department",
        variant: "destructive"
      });
    }
  };

  const removeUserFromDepartment = async (userDepartmentId: string) => {
    try {
      const { error } = await supabase
        .from('user_departments')
        .delete()
        .eq('id', userDepartmentId);
      
      if (error) throw error;
      
      toast({
        title: "Success",
        description: "User removed from department"
      });
      
      fetchAllUsers();
    } catch (error) {
      console.error('Error removing user:', error);
      toast({
        title: "Error",
        description: "Failed to remove user from department",
        variant: "destructive"
      });
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'admin':
        return 'default';
      case 'manager':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const toggleDepartmentExpansion = (userId: string) => {
    setExpandedDepartments(prev => {
      const newSet = new Set(prev);
      if (newSet.has(userId)) {
        newSet.delete(userId);
      } else {
        newSet.add(userId);
      }
      return newSet;
    });
  };

  const getStatusBadge = (user: AuthUser) => {
    if (!user.is_active) {
      return <Badge variant="destructive" className="flex items-center gap-1"><Ban className="h-3 w-3" />Deactivated</Badge>;
    }
    if (!user.email_confirmed_at) {
      return <Badge variant="secondary" className="flex items-center gap-1"><AlertTriangle className="h-3 w-3" />Unconfirmed</Badge>;
    }
    return <Badge variant="default" className="flex items-center gap-1"><CheckCircle className="h-3 w-3" />Active</Badge>;
  };

  // Show loading while checking admin role
  if (adminLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Checking access permissions...</p>
        </div>
      </div>
    );
  }

  // Show access denied if not admin
  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <Lock className="h-12 w-12 text-muted-foreground" />
            </div>
            <CardTitle className="text-destructive">Access Denied</CardTitle>
            <CardDescription>
              You don't have administrator privileges to access this page.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button onClick={() => navigate('/')} className="w-full">
              <Home className="h-4 w-4 mr-2" />
              Return to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="dashboard-card rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-100 rounded-xl">
                <Shield className="h-8 w-8 text-purple-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-foreground">Admin User Management</h1>
                <p className="text-muted-foreground text-lg">Manage all users, permissions, and account settings</p>
              </div>
            </div>
            <Button 
              variant="outline" 
              onClick={() => navigate('/')}
              className="flex items-center gap-2 hover:bg-primary hover:text-primary-foreground transition-colors"
            >
              <Home className="h-4 w-4" />
              Back to Home
            </Button>
          </div>
        </div>

        <Tabs defaultValue="users" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="users" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Gebruikers
            </TabsTrigger>
            <TabsTrigger value="invitations" className="flex items-center gap-2">
              <MailOpen className="h-4 w-4" />
              Uitnodigingen
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users">
            <Card className="dashboard-card">
              <CardHeader className="pb-6">
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="flex items-center gap-3 text-2xl">
                      <Users className="h-6 w-6 text-primary" />
                      Alle gebruikers
                    </CardTitle>
                    <CardDescription className="text-base mt-1">Beheer gebruikers en rechten</CardDescription>
                  </div>
                  <div className="flex items-center gap-3">
                    {companyId && (
                      <>
                        <Button 
                          variant="outline"
                          onClick={() => setIsInviteDialogOpen(true)}
                          className="flex items-center gap-2"
                        >
                          <Send className="h-4 w-4" />
                          Uitnodigen
                        </Button>
                        <Button 
                          onClick={() => setIsCreateDialogOpen(true)}
                          className="flex items-center gap-2"
                        >
                          <UserPlus className="h-4 w-4" />
                          Nieuwe gebruiker
                        </Button>
                      </>
                    )}
                    <Badge className="bg-primary/10 text-primary border-primary/20 text-lg px-4 py-2">
                      {users.length} gebruikers
                    </Badge>
                  </div>
                </div>
                
                {/* Search and Sort Controls */}
                <div className="flex items-center gap-4 mt-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Zoek op naam of email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      if (sortOrder === null) setSortOrder('asc');
                      else if (sortOrder === 'asc') setSortOrder('desc');
                      else setSortOrder(null);
                    }}
                    className="flex items-center gap-2"
                  >
                    {sortOrder === 'asc' ? (
                      <ArrowUp className="h-4 w-4" />
                    ) : sortOrder === 'desc' ? (
                      <ArrowDown className="h-4 w-4" />
                    ) : (
                      <ArrowUpDown className="h-4 w-4" />
                    )}
                    {sortOrder === 'asc' ? 'A-Z' : sortOrder === 'desc' ? 'Z-A' : 'Sorteer'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {loading ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Gebruikers laden...</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Gebruiker</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Company Admin</TableHead>
                        <TableHead>Afdelingen</TableHead>
                        <TableHead>Laatste login</TableHead>
                        <TableHead>Aangemaakt</TableHead>
                        <TableHead>Acties</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users
                        .filter((user) => {
                          if (!searchQuery) return true;
                          const query = searchQuery.toLowerCase();
                          const fullName = `${user.profile?.first_name || ''} ${user.profile?.last_name || ''}`.toLowerCase();
                          const email = user.email.toLowerCase();
                          return fullName.includes(query) || email.includes(query);
                        })
                        .sort((a, b) => {
                          if (!sortOrder) return 0;
                          const nameA = `${a.profile?.first_name || ''} ${a.profile?.last_name || ''}`.toLowerCase();
                          const nameB = `${b.profile?.first_name || ''} ${b.profile?.last_name || ''}`.toLowerCase();
                          if (sortOrder === 'asc') return nameA.localeCompare(nameB);
                          return nameB.localeCompare(nameA);
                        })
                        .map((user) => (
                        <TableRow key={user.id}>
                          <TableCell>
                            <div className="font-medium">
                              {user.profile?.first_name && user.profile?.last_name 
                                ? `${user.profile.first_name} ${user.profile.last_name}`
                                : 'Geen naam ingesteld'
                              }
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Mail className="h-4 w-4 text-muted-foreground" />
                              {user.email}
                            </div>
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(user)}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant={user.is_company_admin ? "default" : "outline"}
                              size="sm"
                              onClick={() => handleToggleCompanyAdmin(user)}
                              disabled={adminActionLoading}
                              className={user.is_company_admin ? "bg-amber-500 hover:bg-amber-600" : ""}
                            >
                              <Crown className={`h-4 w-4 ${user.is_company_admin ? "" : "text-muted-foreground"}`} />
                              {user.is_company_admin ? "Admin" : "Geen"}
                            </Button>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1 max-w-[300px]">
                              {user.departments.length > 0 ? (
                                <>
                                  {(expandedDepartments.has(user.id) ? user.departments : user.departments.slice(0, 2)).map((ud) => (
                                    <div key={ud.id} className="flex items-center gap-1">
                                      <Badge variant={getRoleBadgeVariant(ud.role)} className="text-xs">
                                        {ud.departments.name}
                                      </Badge>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => removeUserFromDepartment(ud.id)}
                                        className="h-5 w-5 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                                        disabled={adminActionLoading}
                                      >
                                        ×
                                      </Button>
                                    </div>
                                  ))}
                                  {user.departments.length > 2 && (
                                    <Badge 
                                      variant="secondary" 
                                      className="text-xs cursor-pointer hover:bg-secondary/80"
                                      onClick={() => toggleDepartmentExpansion(user.id)}
                                    >
                                      {expandedDepartments.has(user.id) 
                                        ? 'Toon minder' 
                                        : `+${user.departments.length - 2} meer`}
                                    </Badge>
                                  )}
                                </>
                              ) : (
                                <span className="text-muted-foreground text-sm">Geen afdelingen</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Calendar className="h-4 w-4" />
                              {formatDate(user.last_sign_in_at)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Calendar className="h-4 w-4" />
                              {formatDate(user.created_at)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setSelectedUser(user);
                                        setIsAssignDialogOpen(true);
                                      }}
                                      disabled={adminActionLoading}
                                    >
                                      <UserPlus className="h-4 w-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Afdeling toewijzen</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setSelectedUser(user);
                                        setEditFirstName(user.profile?.first_name || '');
                                        setEditLastName(user.profile?.last_name || '');
                                        setIsEditDialogOpen(true);
                                      }}
                                      disabled={adminActionLoading}
                                    >
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Profiel bewerken</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setSelectedUser(user);
                                        setIsPasswordDialogOpen(true);
                                      }}
                                      disabled={adminActionLoading}
                                    >
                                      <Key className="h-4 w-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Wachtwoord wijzigen</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              {user.is_active ? (
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleDeactivateUser(user)}
                                        disabled={adminActionLoading}
                                        className="text-destructive hover:text-destructive"
                                      >
                                        <ShieldOff className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>Gebruiker deactiveren</p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              ) : (
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleActivateUser(user)}
                                        disabled={adminActionLoading}
                                        className="text-green-600 hover:text-green-600"
                                      >
                                        <Shield className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>Gebruiker activeren</p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="invitations">
            <Card className="dashboard-card">
              <CardHeader className="pb-6">
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="flex items-center gap-3 text-2xl">
                      <MailOpen className="h-6 w-6 text-primary" />
                      Uitnodigingen
                    </CardTitle>
                    <CardDescription className="text-base mt-1">Beheer openstaande en verzonden uitnodigingen</CardDescription>
                  </div>
                  {companyId && (
                    <Button 
                      onClick={() => setIsInviteDialogOpen(true)}
                      className="flex items-center gap-2"
                    >
                      <Send className="h-4 w-4" />
                      Nieuwe uitnodiging
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <InvitationManagement />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Assign User Dialog */}
        <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Assign User to Department</DialogTitle>
              <DialogDescription>
                {selectedUser && (
                  <>Assign {selectedUser.profile?.first_name && selectedUser.profile?.last_name 
                    ? `${selectedUser.profile.first_name} ${selectedUser.profile.last_name}`
                    : selectedUser.email
                  } to a department with a specific role.</>
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="department">Department</Label>
                <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments
                      .filter(dept => !selectedUser?.departments.some(ud => ud.department_id === dept.id))
                      .map((dept) => (
                        <SelectItem key={dept.id} value={dept.id}>
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4" />
                            {dept.name}
                          </div>
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="role">Role</Label>
                <Select value={selectedRole} onValueChange={setSelectedRole}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="member">Member</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAssignDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={assignUserToDepartment} disabled={!selectedDepartment || adminActionLoading}>
                Assign User
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Reset Password Dialog */}
        <Dialog open={isPasswordDialogOpen} onOpenChange={setIsPasswordDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Reset Password</DialogTitle>
              <DialogDescription>
                {selectedUser && (
                  <>Set a new password for {selectedUser.email}</>
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="password">New Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsPasswordDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleResetPassword} disabled={!newPassword || adminActionLoading}>
                Reset Password
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Profile Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Edit User Profile</DialogTitle>
              <DialogDescription>
                {selectedUser && (
                  <>Update profile information for {selectedUser.email}</>
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={editFirstName}
                  onChange={(e) => setEditFirstName(e.target.value)}
                  placeholder="Enter first name"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={editLastName}
                  onChange={(e) => setEditLastName(e.target.value)}
                  placeholder="Enter last name"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateProfile} disabled={adminActionLoading}>
                Update Profile
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create User Dialog */}
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Nieuwe gebruiker aanmaken</DialogTitle>
              <DialogDescription>
                Maak een nieuwe gebruiker aan voor dit bedrijf. De gebruiker kan direct inloggen.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="createFirstName">Voornaam</Label>
                  <Input
                    id="createFirstName"
                    value={createFirstName}
                    onChange={(e) => setCreateFirstName(e.target.value)}
                    placeholder="Voornaam"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="createLastName">Achternaam</Label>
                  <Input
                    id="createLastName"
                    value={createLastName}
                    onChange={(e) => setCreateLastName(e.target.value)}
                    placeholder="Achternaam"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="createEmail">Email *</Label>
                <Input
                  id="createEmail"
                  type="email"
                  value={createEmail}
                  onChange={(e) => setCreateEmail(e.target.value)}
                  placeholder="email@voorbeeld.nl"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="createPassword">Wachtwoord *</Label>
                <Input
                  id="createPassword"
                  type="password"
                  value={createPassword}
                  onChange={(e) => setCreatePassword(e.target.value)}
                  placeholder="Minimaal 6 tekens"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="createDepartment">Afdeling (optioneel)</Label>
                <Select value={createDepartment} onValueChange={setCreateDepartment}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecteer een afdeling" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-3 p-3 border rounded-lg bg-amber-50 dark:bg-amber-950/20">
                <Checkbox 
                  id="createIsCompanyAdmin" 
                  checked={createIsCompanyAdmin}
                  onCheckedChange={(checked) => setCreateIsCompanyAdmin(checked === true)}
                />
                <div className="flex-1">
                  <Label htmlFor="createIsCompanyAdmin" className="flex items-center gap-2 cursor-pointer">
                    <Crown className="h-4 w-4 text-amber-600" />
                    Company Admin
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Kan gebruikers en instellingen beheren binnen dit bedrijf
                  </p>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Annuleren
              </Button>
              <Button onClick={handleCreateUser} disabled={!createEmail || !createPassword || adminActionLoading}>
                {adminActionLoading ? "Aanmaken..." : "Gebruiker aanmaken"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Invite User Dialog */}
        <InviteUserDialog 
          open={isInviteDialogOpen} 
          onOpenChange={setIsInviteDialogOpen}
          onSuccess={fetchAllUsers}
        />
      </div>
    </div>
  );
};

export default UserManagement;