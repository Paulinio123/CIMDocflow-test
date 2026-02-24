import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with service role (admin privileges)
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Verify the user making the request is authenticated
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user has admin role OR is company admin
    const { data: userRole } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    const { data: companyAdmin } = await supabaseAdmin
      .from('company_admins')
      .select('company_id')
      .eq('user_id', user.id)
      .maybeSingle();

    const isSuperAdmin = !!userRole;
    const isCompanyAdmin = !!companyAdmin;

    if (!isSuperAdmin && !isCompanyAdmin) {
      return new Response(
        JSON.stringify({ error: 'Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body to get company_id
    let companyId: string | null = null;
    if (req.method === 'POST') {
      try {
        const body = await req.json();
        companyId = body.company_id || null;
      } catch {
        // No body or invalid JSON
      }
    }

    // Parse query parameters
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '50');

    // If company_id is provided, only get users that belong to that company
    if (companyId) {
      // Get profiles that belong to this company
      const { data: companyProfiles } = await supabaseAdmin
        .from('profiles')
        .select('user_id')
        .eq('company_id', companyId);

      // Also get users assigned to departments in this company
      const { data: companyDepartmentUsers } = await supabaseAdmin
        .from('user_departments')
        .select('user_id')
        .eq('company_id', companyId);

      // Combine unique user IDs
      const profileUserIds = companyProfiles?.map(p => p.user_id) || [];
      const deptUserIds = companyDepartmentUsers?.map(ud => ud.user_id) || [];
      const uniqueUserIds = [...new Set([...profileUserIds, ...deptUserIds])];

      if (uniqueUserIds.length === 0) {
        return new Response(
          JSON.stringify({ 
            users: [],
            pagination: { page, limit, total: 0 }
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Get user details from auth for these specific users
      const { data: allAuthUsers } = await supabaseAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 1000
      });

      // Filter to only company users
      const companyAuthUsers = allAuthUsers?.users.filter(u => uniqueUserIds.includes(u.id)) || [];

      // Get profile data for these users
      const { data: profiles } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .in('user_id', uniqueUserIds);

      // Get department assignments for this company only
      const { data: userDepartments } = await supabaseAdmin
        .from('user_departments')
        .select(`
          *,
          departments (
            id,
            name,
            description
          )
        `)
        .eq('company_id', companyId)
        .in('user_id', uniqueUserIds);

      // Get company admins for this company
      const { data: companyAdmins } = await supabaseAdmin
        .from('company_admins')
        .select('user_id')
        .eq('company_id', companyId);

      const companyAdminUserIds = new Set(companyAdmins?.map(ca => ca.user_id) || []);

      // Combine the data
      const combinedUsers = companyAuthUsers.map(authUser => {
        const profile = profiles?.find(p => p.user_id === authUser.id);
        const departments = userDepartments?.filter(ud => ud.user_id === authUser.id) || [];
        
        return {
          id: authUser.id,
          email: authUser.email,
          created_at: authUser.created_at,
          last_sign_in_at: authUser.last_sign_in_at,
          email_confirmed_at: authUser.email_confirmed_at,
          user_metadata: authUser.user_metadata,
          profile: profile,
          departments: departments,
          is_active: true,
          is_company_admin: companyAdminUserIds.has(authUser.id)
        };
      });

      // Apply pagination
      const paginatedUsers = combinedUsers.slice((page - 1) * limit, page * limit);

      return new Response(
        JSON.stringify({ 
          users: paginatedUsers,
          pagination: {
            page: page,
            limit: limit,
            total: combinedUsers.length
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // No company filter - return all users (for super admins viewing all)
    const { data: users, error: usersError } = await supabaseAdmin.auth.admin.listUsers({
      page: page,
      perPage: limit
    });

    if (usersError) {
      return new Response(
        JSON.stringify({ error: usersError.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get profile data for these users
    const userIds = users.users.map(user => user.id);
    const { data: profiles } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .in('user_id', userIds);

    // Get department assignments
    const { data: userDepartments } = await supabaseAdmin
      .from('user_departments')
      .select(`
        *,
        departments (
          id,
          name,
          description
        )
      `)
      .in('user_id', userIds);

    // Get company admins
    const { data: allCompanyAdmins } = await supabaseAdmin
      .from('company_admins')
      .select('user_id, company_id')
      .in('user_id', userIds);

    // Combine the data
    const combinedUsers = users.users.map(authUser => {
      const profile = profiles?.find(p => p.user_id === authUser.id);
      const departments = userDepartments?.filter(ud => ud.user_id === authUser.id) || [];
      const isCompanyAdmin = allCompanyAdmins?.some(ca => ca.user_id === authUser.id) || false;
      
      return {
        id: authUser.id,
        email: authUser.email,
        created_at: authUser.created_at,
        last_sign_in_at: authUser.last_sign_in_at,
        email_confirmed_at: authUser.email_confirmed_at,
        user_metadata: authUser.user_metadata,
        profile: profile,
        departments: departments,
        is_active: true,
        is_company_admin: isCompanyAdmin
      };
    });

    return new Response(
      JSON.stringify({ 
        users: combinedUsers,
        pagination: {
          page: page,
          limit: limit,
          total: 'total' in users ? users.total : combinedUsers.length
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in list-all-users function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
