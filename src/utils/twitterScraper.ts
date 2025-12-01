export interface TwitterProfileData {
  account_handle: string;
  account_name: string;
  follower_count: number;
  account_url: string;
  bio?: string;
  verified?: boolean;
}

export async function fetchTwitterProfile(username: string): Promise<TwitterProfileData> {
  const cleanUsername = username.replace('@', '').trim();

  if (!cleanUsername) {
    throw new Error('Please enter a valid username');
  }

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl) {
    throw new Error('Supabase URL not configured');
  }

  if (!supabaseAnonKey) {
    throw new Error('Supabase API key not configured');
  }

  try {
    const response = await fetch(
      `${supabaseUrl}/functions/v1/fetch-twitter-profile?username=${encodeURIComponent(cleanUsername)}`,
      {
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));

      if (response.status === 404) {
        throw new Error('Twitter account not found');
      }
      if (response.status === 429) {
        throw new Error('Rate limit exceeded. Please try again later.');
      }
      if (response.status === 401 || response.status === 403) {
        throw new Error('Twitter API authentication failed');
      }

      throw new Error(errorData.error || 'Failed to fetch Twitter data');
    }

    const result = await response.json();

    if (!result.data) {
      throw new Error('Twitter account not found');
    }

    const data = result.data;

    return {
      account_handle: cleanUsername,
      account_name: data.name || cleanUsername,
      follower_count: data.public_metrics?.followers_count || 0,
      account_url: `https://x.com/${cleanUsername}`,
      bio: data.description || '',
      verified: data.verified || false
    };
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Unable to fetch Twitter profile data');
  }
}

export function formatFollowerCount(count: number): string {
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M`;
  }
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K`;
  }
  return count.toString();
}
