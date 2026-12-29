import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import logoImg from '../assets/logo.png';
import { supabase } from '../services/supabaseClient';
import { getCurrentUserAccess, deletePostWithMedia } from '../services/postsService';
import CreatePostBox from '../components/CreatePostBox';
import ShareButton from '../components/ShareButton';

export default function AboutUs() {
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const [access, setAccess] = useState({
    user: null,
    profile: null,
    canPost: false,
    isSuperAdmin: false,
  });
  const [loadingAccess, setLoadingAccess] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const fetchPosts = async () => {
    setLoadingPosts(true);
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setPosts(data);
    }
    setLoadingPosts(false);
  };

  const refreshAccess = async () => {
    setLoadingAccess(true);
    try {
      const nextAccess = await getCurrentUserAccess();
      setAccess(nextAccess);
    } catch (err) {
      console.error('Access check error:', err);
      const { data } = await supabase.auth.getSession();
      const sessionUser = data?.session?.user ?? null;
      setAccess((prev) => ({
        user: sessionUser,
        profile: sessionUser ? prev.profile : null,
        canPost: false,
        isSuperAdmin: false,
      }));
    } finally {
      setLoadingAccess(false);
    }
  };

  useEffect(() => {
    fetchPosts();
    refreshAccess();

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setAccess({ user: null, profile: null, canPost: false, isSuperAdmin: false });
      } else if (event === 'SIGNED_IN' && session?.user) {
        refreshAccess();
      }
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setAuthError(error.message);
      setAuthLoading(false);
      return;
    }

    setEmail('');
    setPassword('');
    if (data?.user) {
      setAccess((prev) => ({ ...prev, user: data.user }));
    }
    await refreshAccess();
    await fetchPosts();
    setAuthLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setAccess({ user: null, profile: null, canPost: false, isSuperAdmin: false });
  };

  const handlePostCreated = (newPost) => {
    setPosts((prev) => [newPost, ...prev]);
  };

  const handleDeletePost = async (post) => {
    if (deletingId === post.id) return;

    const confirmed = window.confirm('क्या आप इस पोस्ट को डिलीट करना चाहते हैं?');
    if (!confirmed) return;

    setDeletingId(post.id);

    try {
      await deletePostWithMedia(post, 'news-images');
      setPosts((prev) => prev.filter((item) => item.id !== post.id));
    } catch (error) {
      alert('पोस्ट डिलीट नहीं हो पाई: ' + (error?.message || 'Unknown error'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-[#f1f5f9] min-h-screen py-10">
      <div className="max-w-5xl mx-auto px-4 space-y-8">
        <div className="bg-white rounded-2xl p-6 sm:p-10 border border-gray-200 shadow-sm text-center">
          <div className="inline-block p-2 bg-white rounded-2xl shadow-md border border-gray-100 mb-4">
            <img
              src={logoImg}
              alt="Shoonysesikhar (शून्य से शिखर)"
              className="h-24 sm:h-32 w-auto object-contain mx-auto"
            />
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-gray-900 tracking-tight">
            Shoonysesikhar (शून्य से शिखर)
          </h1>
          <p className="text-sm sm:text-base font-bold text-[#d60000] mt-1">
            "सत्य की खोज जनता की आवाज"
          </p>
          <p className="text-xs sm:text-sm text-gray-500 max-w-xl mx-auto mt-2">
            राष्ट्रीय हिंदी समाचार पत्र एवं डिजिटल न्यूज़ नेटवर्क — मध्य प्रदेश, छत्तीसगढ़, गुजरात, राजस्थान व उत्तर प्रदेश
          </p>
        </div>

        <div className="space-y-6">
          {loadingAccess ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-500">
              अनुमति जांच रहे हैं...
            </div>
          ) : !access.user ? (
            <form
              onSubmit={handleLogin}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs space-y-3"
            >
              <h3 className="text-base font-bold text-gray-900">Reporter / Admin Login</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800"
                />
              </div>
              {authError && <p className="text-xs font-medium text-red-600">{authError}</p>}
              <button
                type="submit"
                disabled={authLoading}
                className="rounded-lg bg-[#d60000] px-4 py-2 text-sm font-semibold text-white hover:bg-[#b00000] disabled:opacity-50"
              >
                {authLoading ? 'लॉगिन हो रहा है...' : 'Login'}
              </button>
            </form>
          ) : (
            <div className="rounded-2xl border border-gray-200 bg-white px-5 py-3.5 text-xs sm:text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-gray-700">
                  Logged in: <strong>{access.user.email}</strong>{' '}
                  <span className="ml-1 rounded bg-gray-100 px-2 py-0.5 font-semibold text-gray-800">
                    {access.profile?.role || 'reader'}
                  </span>
                  {!access.canPost && (
                    <span className="ml-2 text-amber-700 font-medium">
                      (पोस्ट करने की अनुमति नहीं है)
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-200"
                >
                  Logout
                </button>
              </div>
            </div>
          )}

          {access.canPost && <CreatePostBox onPostCreated={handlePostCreated} />}

          <div className="space-y-4">
            <h2 className="text-lg font-bold text-gray-900">हालिया पोस्ट्स</h2>

            {loadingPosts ? (
              <p className="text-sm text-gray-500">पोस्ट्स लोड हो रही हैं...</p>
            ) : posts.length === 0 ? (
              <p className="text-sm text-gray-500">अभी कोई पोस्ट नहीं है।</p>
            ) : (
              posts.map((post) => {
                const canDeleteThisPost =
                  access.isSuperAdmin ||
                  (access.user && post.author_id === access.user.id);

                return (
                  <article
                    key={post.id}
                    className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-red-50 px-2.5 py-0.5 font-semibold text-[#d60000]">
                          {post.category}
                        </span>
                        <span>{new Date(post.created_at).toLocaleString('hi-IN')}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <ShareButton post={post} />

                        {canDeleteThisPost && (
                          <button
                            type="button"
                            disabled={deletingId === post.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeletePost(post);
                            }}
                            className="rounded bg-red-600 px-3 py-1 font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                          >
                            {deletingId === post.id ? 'हट रहा है...' : 'डिलीट'}
                          </button>
                        )}
                      </div>
                    </div>

                    <Link
                      to={`/news/${post.id}`}
                      state={{ post }}
                      className="block space-y-3 group"
                    >
                      {post.caption && (
                        <p className="whitespace-pre-line text-sm text-gray-800 group-hover:text-[#d60000]">
                          {post.caption}
                        </p>
                      )}

                      {post.image_url && (
                        <img
                          src={post.image_url}
                          alt={post.caption || 'News post'}
                          className="max-h-96 w-full rounded-xl object-cover"
                        />
                      )}
                    </Link>
                  </article>
                );
              })
            )}
          </div>
        </div>

        <div className="text-center pt-2">
          <Link to="/" className="text-sm font-semibold text-[#d60000] hover:underline">
            ← होम पेज पर वापस जाएं
          </Link>
        </div>
      </div>
    </div>
  );
}