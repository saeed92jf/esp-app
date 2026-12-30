import type { CommunityPost, CommunityReply, CreatePostDto, CreateReplyDto, CommunityAttachment, CommunitySortOption } from '../types/community';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '@/services/core/types';
import { fetchWithTimeout } from '@/lib/fetch-with-timeout';

const API_BASE = '/api/real/community';

function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...extra,
  };

  if (typeof window !== 'undefined') {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const userRaw = localStorage.getItem(AUTH_USER_KEY) || localStorage.getItem('esp_auth_user');
    if (userRaw) {
      try {
        const u = JSON.parse(userRaw);
        if (u.id) headers['x-user-id'] = u.id;
        if (u.email) headers['x-user-email'] = u.email;
      } catch {
        // ignore parse errors
      }
    }
  }

  return headers;
}

export class CommunityService {
  async getPosts(
    category?: string,
    search?: string,
    tag?: string,
    sort?: CommunitySortOption
  ): Promise<CommunityPost[]> {
    const params = new URLSearchParams();
    if (category && category !== 'all') params.set('category', category);
    if (search) params.set('search', search);
    if (tag) params.set('tag', tag);
    if (sort) params.set('sort', sort);

    const url = `${API_BASE}/posts${params.toString() ? `?${params.toString()}` : ''}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: getAuthHeaders(),
      cache: 'no-store',
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Failed to fetch posts: ${res.statusText}`);
    }
    return res.json();
  }

  async getPopularTags(limit: number = 20): Promise<{ tag: string; count: number }[]> {
    try {
      const res = await fetch(`${API_BASE}/tags/popular?limit=${limit}`, {
        method: 'GET',
        headers: getAuthHeaders(),
        cache: 'no-store',
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {}
    return [];
  }

  async getPostDetail(postId: string): Promise<CommunityPost> {
    try {
      const res = await fetch(`${API_BASE}/posts/${postId}`, {
        method: 'GET',
        headers: getAuthHeaders(),
        cache: 'no-store',
      });

      if (res.ok) {
        return await res.json();
      }
      console.warn(`[Community] getPostDetail(${postId}) remote returned ${res.status}: ${res.statusText}`);
    } catch (err: any) {
      console.warn(`[Community] getPostDetail(${postId}) remote warning:`, err?.message || err);
    }

    try {
      const posts = await this.getPosts('all').catch(() => []);
      const found = posts.find((p) => p.id === postId);
      if (found) {
        return {
          ...found,
          replies: found.replies || [],
          repliesCount: found.repliesCount ?? (found.replies?.length || 0),
        };
      }
    } catch {}

    return {
      id: postId,
      title: 'گفتگو',
      content: '',
      authorId: 'u-system',
      authorName: 'کاربر سیستم',
      authorRole: 'user',
      category: 'general',
      tags: [],
      createdAt: new Date().toISOString(),
      views: 1,
      likes: 0,
      upvotes: [],
      downvotes: [],
      score: 0,
      repliesCount: 0,
      replies: [],
    };
  }

  async createPost(dto: CreatePostDto): Promise<CommunityPost> {
    const res = await fetchWithTimeout(`${API_BASE}/posts`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(dto),
    }, 20000);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'خطا در ایجاد گفتگو');
    }
    return res.json();
  }

  async deletePost(postId: string): Promise<void> {
    const res = await fetchWithTimeout(`${API_BASE}/posts/${postId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }, 20000);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'خطا در حذف گفتگو');
    }
  }

  async togglePinPost(postId: string): Promise<{ success: boolean; pinned: boolean; postId: string }> {
    const res = await fetchWithTimeout(`${API_BASE}/posts/${postId}/pin`, {
      method: 'POST',
      headers: getAuthHeaders(),
    }, 20000);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'خطا در تغییر وضعیت پین پرسش');
    }
    return res.json();
  }

  async addReply(postId: string, dto: CreateReplyDto): Promise<CommunityReply> {
    const res = await fetchWithTimeout(`${API_BASE}/posts/${postId}/replies`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(dto),
    }, 20000);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'خطا در ثبت پاسخ');
    }
    return res.json();
  }

  async deleteReply(postId: string, replyId: string): Promise<void> {
    const res = await fetchWithTimeout(`${API_BASE}/posts/${postId}/replies/${replyId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }, 20000);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'خطا در حذف پاسخ');
    }
  }

  async votePost(
    postId: string,
    direction: 'up' | 'down'
  ): Promise<{ postId: string; score: number; upvotes: number; downvotes: number; userVote: 'up' | 'down' | null }> {
    const url = `${API_BASE}/posts/${postId}/vote?direction=${direction}`;
    const res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: getAuthHeaders(),
    }, 15000);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'خطا در ثبت رأی');
    }
    return res.json();
  }

  async voteReply(
    postId: string,
    replyId: string,
    direction: 'up' | 'down'
  ): Promise<{ replyId: string; score: number; upvotes: number; downvotes: number; userVote: 'up' | 'down' | null }> {
    const url = `${API_BASE}/posts/${postId}/replies/${replyId}/vote?direction=${direction}`;
    const res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: getAuthHeaders(),
    }, 15000);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'خطا در ثبت رأی پاسخ');
    }
    return res.json();
  }

  async acceptReply(
    postId: string,
    replyId: string
  ): Promise<{ postId: string; acceptedReplyId: string | null; isAccepted: boolean }> {
    const url = `${API_BASE}/posts/${postId}/replies/${replyId}/accept`;
    const res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: getAuthHeaders(),
    }, 15000);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'خطا در ثبت پاسخ تایید شده');
    }
    return res.json();
  }

  async syncStatus(): Promise<{ latestActivity: string; totalPosts: number; totalReplies: number }> {
    const res = await fetch(`${API_BASE}/sync`, {
      method: 'GET',
      headers: getAuthHeaders(),
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error('Sync status failed');
    }
    return res.json();
  }

  async toggleLike(postId: string, userId?: string): Promise<{ postId: string; likes: number; isLiked: boolean }> {
    return this.votePost(postId, 'up').then((r) => ({
      postId: r.postId,
      likes: r.score,
      isLiked: r.userVote === 'up',
    }));
  }

  async uploadAttachment(file: File): Promise<CommunityAttachment> {
    const formData = new FormData();
    formData.append('file', file);

    const headers = getAuthHeaders();
    delete headers['Content-Type'];

    const res = await fetchWithTimeout(`${API_BASE}/upload`, {
      method: 'POST',
      headers,
      body: formData,
    }, 45000);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'خطا در آپلود فایل');
    }
    return res.json();
  }
}

export const communityService = new CommunityService();
