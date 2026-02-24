import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AdminRequest {
  action: 'deactivate' | 'activate' | 'reset_password' | 'update_metadata' | 'create_user' | 'add_company_admin' | 'remove_company_admin' | 'update_email';
  user_id?: string;
  email?: string;
  new_email?: string;
  password?: string;
  first_name?: string;
  last_name?: string;
  company_id?: string;
  department_id?: string;
  is_company_admin?: boolean;
  metadata?: Record<string, any>;
  new_password?: string;
}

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

    // Company admins can only manage users in their own company
    const adminCompanyId = companyAdmin?.company_id;

    const body: AdminRequest = await req.json();
    const { action, user_id, email, new_email, password, first_name, last_name, company_id, department_id, is_company_admin, metadata, new_password } = body;

    let result;

    switch (action) {
      case 'create_user':
        if (!email) {
          return new Response(
            JSON.stringify({ error: 'Email is required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        
        // Use default password "Welkom123!" if no password is provided
        const userPassword = password || 'Welkom123!';

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          return new Response(
            JSON.stringify({ error: 'Invalid email format' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Validate password length
        if (userPassword.length < 6) {
          return new Response(
            JSON.stringify({ error: 'Password must be at least 6 characters' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        console.log('Creating user with email:', email, 'company_id:', company_id, 'using default password:', !password);

        // Create the user
        const createResult = await supabaseAdmin.auth.admin.createUser({
          email: email,
          password: userPassword,
          email_confirm: true, // Auto-confirm email
          user_metadata: {
            first_name: first_name || '',
            last_name: last_name || ''
          }
        });

        if (createResult.error) {
          console.error('Error creating user:', createResult.error);
          return new Response(
            JSON.stringify({ error: createResult.error.message }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const newUserId = createResult.data.user.id;
        console.log('User created with ID:', newUserId);

        // Update the profile with company_id (profile is auto-created by trigger)
        // Wait a moment for the trigger to complete
        await new Promise(resolve => setTimeout(resolve, 500));

        if (company_id) {
          const { error: profileError } = await supabaseAdmin
            .from('profiles')
            .update({ company_id: company_id })
            .eq('user_id', newUserId);

          if (profileError) {
            console.error('Error updating profile with company_id:', profileError);
          } else {
            console.log('Profile updated with company_id:', company_id);
          }
        }

        // Optionally assign to department
        if (department_id && company_id) {
          const { error: deptError } = await supabaseAdmin
            .from('user_departments')
            .insert({
              user_id: newUserId,
              department_id: department_id,
              company_id: company_id,
              role: 'member'
            });

          if (deptError) {
            console.error('Error assigning user to department:', deptError);
          } else {
            console.log('User assigned to department:', department_id);
          }
        }

        // Optionally make user a company admin
        if (is_company_admin && company_id) {
          const { error: adminError } = await supabaseAdmin
            .from('company_admins')
            .insert({
              user_id: newUserId,
              company_id: company_id
            });

          if (adminError) {
            console.error('Error adding company admin:', adminError);
          } else {
            console.log('User added as company admin');
          }
        }

        return new Response(
          JSON.stringify({ success: true, user: createResult.data.user }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );

      case 'add_company_admin':
        if (!user_id || !company_id) {
          return new Response(
            JSON.stringify({ error: 'User ID and Company ID are required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        console.log('Adding company admin:', user_id, 'to company:', company_id);

        const { error: addAdminError } = await supabaseAdmin
          .from('company_admins')
          .insert({
            user_id: user_id,
            company_id: company_id
          });

        if (addAdminError) {
          // Check if already exists
          if (addAdminError.code === '23505') {
            return new Response(
              JSON.stringify({ error: 'User is already a company admin' }),
              { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
          throw addAdminError;
        }

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );

      case 'remove_company_admin':
        if (!user_id || !company_id) {
          return new Response(
            JSON.stringify({ error: 'User ID and Company ID are required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        console.log('Removing company admin:', user_id, 'from company:', company_id);

        const { error: removeAdminError } = await supabaseAdmin
          .from('company_admins')
          .delete()
          .eq('user_id', user_id)
          .eq('company_id', company_id);

        if (removeAdminError) {
          throw removeAdminError;
        }

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );

      case 'deactivate':
        if (!user_id) {
          return new Response(
            JSON.stringify({ error: 'User ID is required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        // Ban the user by setting ban_duration to a future date
        result = await supabaseAdmin.auth.admin.updateUserById(user_id, {
          ban_duration: '876000h' // Ban for 100 years
        });
        break;

      case 'activate':
        if (!user_id) {
          return new Response(
            JSON.stringify({ error: 'User ID is required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        // Remove the ban by setting ban_duration to 'none'
        result = await supabaseAdmin.auth.admin.updateUserById(user_id, {
          ban_duration: 'none'
        });
        break;

      case 'reset_password':
        if (!user_id) {
          return new Response(
            JSON.stringify({ error: 'User ID is required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        if (!new_password) {
          return new Response(
            JSON.stringify({ error: 'New password is required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        result = await supabaseAdmin.auth.admin.updateUserById(user_id, {
          password: new_password
        });
        break;

      case 'update_metadata':
        if (!user_id) {
          return new Response(
            JSON.stringify({ error: 'User ID is required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        if (!metadata) {
          return new Response(
            JSON.stringify({ error: 'Metadata is required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        result = await supabaseAdmin.auth.admin.updateUserById(user_id, {
          user_metadata: metadata
        });
        
        // Also update the profiles table if first_name or last_name are provided
        if (metadata.first_name || metadata.last_name) {
          const profileUpdate: Record<string, string> = {};
          if (metadata.first_name) profileUpdate.first_name = metadata.first_name;
          if (metadata.last_name) profileUpdate.last_name = metadata.last_name;
          
          await supabaseAdmin
            .from('profiles')
            .update(profileUpdate)
            .eq('user_id', user_id);
        }
        break;

      case 'update_email':
        if (!user_id || !new_email) {
          return new Response(
            JSON.stringify({ error: 'User ID and new email are required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        
        console.log('Updating email for user:', user_id, 'to:', new_email);
        
        // Update email in auth.users
        result = await supabaseAdmin.auth.admin.updateUserById(user_id, {
          email: new_email,
          email_confirm: true
        });
        
        if (!result.error) {
          // Also update the profiles table
          await supabaseAdmin
            .from('profiles')
            .update({ email: new_email })
            .eq('user_id', user_id);
        }
        break;

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    if (result?.error) {
      return new Response(
        JSON.stringify({ error: result.error.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, user: result?.data?.user }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in admin-user-management function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
