import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.47.10';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ManageUserRequest {
  action: 'create_user' | 'update_user' | 'toggle_status';
  userId?: string;
  name?: string;
  username?: string;
  email?: string;
  password?: string;
  role?: 'admin' | 'staff';
  isActive?: boolean;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authHeader = req.headers.get('Authorization') ?? '';

    // Verify caller identity and confirm active Admin role
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user: caller },
      error: authErr,
    } = await callerClient.auth.getUser();

    if (authErr || !caller) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: callerProfile } = await adminClient
      .from('users')
      .select('role, is_active')
      .eq('user_id', caller.id)
      .single();

    if (!callerProfile || !callerProfile.is_active || callerProfile.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'Forbidden: Admin access required.' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = (await req.json()) as ManageUserRequest;

    if (body.action === 'create_user') {
      if (!body.email || !body.password || !body.name || !body.username) {
        return new Response(JSON.stringify({ error: 'Missing required user fields.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const role = body.role === 'admin' ? 'admin' : 'staff';
      const { data: createdAuth, error: createErr } = await adminClient.auth.admin.createUser({
        email: body.email.trim(),
        password: body.password,
        email_confirm: true,
        user_metadata: { name: body.name.trim(), username: body.username.trim(), role },
      });

      if (createErr || !createdAuth.user) {
        return new Response(JSON.stringify({ error: createErr?.message ?? 'Failed to create user.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: profile, error: profErr } = await adminClient
        .from('users')
        .upsert({
          user_id: createdAuth.user.id,
          name: body.name.trim(),
          username: body.username.trim(),
          email: body.email.trim(),
          role,
          is_active: true,
        })
        .select()
        .single();

      if (profErr) {
        return new Response(JSON.stringify({ error: profErr.message }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ user: profile }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (body.action === 'update_user' && body.userId) {
      const role = body.role === 'admin' ? 'admin' : 'staff';
      const { error: authUpdErr } = await adminClient.auth.admin.updateUserById(body.userId, {
        email: body.email?.trim(),
        user_metadata: { name: body.name?.trim(), username: body.username?.trim(), role },
      });
      if (authUpdErr) {
        return new Response(JSON.stringify({ error: authUpdErr.message }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: profile, error: updErr } = await adminClient
        .from('users')
        .update({
          name: body.name?.trim(),
          username: body.username?.trim(),
          email: body.email?.trim(),
          role,
        })
        .eq('user_id', body.userId)
        .select()
        .single();

      if (updErr) {
        return new Response(JSON.stringify({ error: updErr.message }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ user: profile }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (body.action === 'toggle_status' && body.userId) {
      if (body.userId === caller.id) {
        return new Response(JSON.stringify({ error: 'Cannot disable your own active admin account.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const nextActive = Boolean(body.isActive);
      const { error: banErr } = await adminClient.auth.admin.updateUserById(body.userId, {
        ban_duration: nextActive ? 'none' : '876000h',
      });
      if (banErr) {
        return new Response(JSON.stringify({ error: banErr.message }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: profile, error: updErr } = await adminClient
        .from('users')
        .update({ is_active: nextActive })
        .eq('user_id', body.userId)
        .select()
        .single();

      if (updErr) {
        return new Response(JSON.stringify({ error: updErr.message }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ user: profile }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Unsupported action.' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
