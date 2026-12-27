import { supabase } from './supabaseClient';

const DEFAULT_BUCKET = 'news-images';

export async function fetchPublishedPosts() {
  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .eq('status', 'published')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function getCurrentUserAccess() {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;

  const sessionUser = sessionData?.session?.user ?? null;
  if (!sessionUser) {
    return {
      user: null,
      profile: null,
      canPost: false,
      isSuperAdmin: false,
    };
  }

  let activeUser = sessionUser;
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (!authError && authData?.user) {
    activeUser = authData.user;
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, can_post')
    .eq('id', activeUser.id)
    .maybeSingle();

  if (profileError) {
    return {
      user: activeUser,
      profile: null,
      canPost: false,
      isSuperAdmin: false,
      profileError: profileError.message,
    };
  }

  const isSuperAdmin = profile?.role === 'super_admin';
  const canPost = isSuperAdmin || Boolean(profile?.can_post);

  return {
    user: activeUser,
    profile,
    canPost,
    isSuperAdmin,
  };
}

function getStoragePathFromUrl(url, bucket = DEFAULT_BUCKET) {
  if (!url) return null;
  const marker = `/object/public/${bucket}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(url.slice(idx + marker.length));
}

export async function deletePostWithMedia(post, bucket = DEFAULT_BUCKET) {
  const storagePath = post?.image_path || getStoragePathFromUrl(post?.image_url, bucket);

  if (storagePath) {
    const { error: storageError } = await supabase.storage
      .from(bucket)
      .remove([storagePath]);

    if (storageError) {
      console.warn('Storage delete warning:', storageError.message);
    }
  }

  const { error } = await supabase
    .from('posts')
    .delete()
    .eq('id', post.id);

  if (error) throw error;
}