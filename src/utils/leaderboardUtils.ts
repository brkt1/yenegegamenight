import { useAuthStore } from '../stores/authStore';

export interface LeaderboardScore {
  userId: string;
  score: number;
  gameType?: string;
}

export interface LeaderboardUpdateResponse {
  message: string;
  newTotal: number;
  previousTotal?: number;
  addedScore: number;
}

/**
 * Updates a user's score in the global leaderboard
 * @param scoreData - The score data to update
 * @returns Promise with the update response
 */
export const updateGlobalLeaderboardScore = async (
  scoreData: LeaderboardScore
): Promise<LeaderboardUpdateResponse> => {
  const { session } = useAuthStore.getState();
  
  if (!session?.access_token) {
    throw new Error('No authentication token available');
  }

  const response = await fetch('/api/enhanced-leaderboard/update-score', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(scoreData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to update score: ${response.status}`);
  }

  return response.json();
};

/**
 * Fetches a user's current leaderboard information
 * @param userId - The user ID to fetch
 * @returns Promise with the user's leaderboard data
 */
export const getUserLeaderboardData = async (userId: string) => {
  const { session } = useAuthStore.getState();
  
  if (!session?.access_token) {
    throw new Error('No authentication token available');
  }

  const response = await fetch(`/api/enhanced-leaderboard/user/${userId}`, {
    headers: {
      'Authorization': `Bearer ${session.access_token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to fetch user data: ${response.status}`);
  }

  return response.json();
};

/**
 * Fetches leaderboard statistics
 * @returns Promise with the leaderboard stats
 */
export const getLeaderboardStats = async () => {
  const { session } = useAuthStore.getState();
  
  if (!session?.access_token) {
    throw new Error('No authentication token available');
  }

  const response = await fetch('/api/enhanced-leaderboard/stats', {
    headers: {
      'Authorization': `Bearer ${session.access_token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to fetch stats: ${response.status}`);
  }

  return response.json();
};

/**
 * Formats a score number with appropriate suffixes (K, M, B)
 * @param score - The score to format
 * @returns Formatted score string
 */
export const formatScore = (score: number): string => {
  if (score >= 1000000000) {
    return `${(score / 1000000000).toFixed(1)}B`;
  }
  if (score >= 1000000) {
    return `${(score / 1000000).toFixed(1)}M`;
  }
  if (score >= 1000) {
    return `${(score / 1000).toFixed(1)}K`;
  }
  return score.toString();
};

/**
 * Gets the appropriate emoji for a rank position
 * @param rank - The rank position
 * @returns Emoji string
 */
export const getRankEmoji = (rank: number): string => {
  switch (rank) {
    case 1:
      return '🥇';
    case 2:
      return '🥈';
    case 3:
      return '🥉';
    case 4:
    case 5:
      return '🏅';
    case 6:
    case 7:
    case 8:
    case 9:
    case 10:
      return '🎖️';
    default:
      return '⭐';
  }
};

/**
 * Gets the appropriate color class for a rank position
 * @param rank - The rank position
 * @returns Tailwind CSS color class
 */
export const getRankColorClass = (rank: number): string => {
  switch (rank) {
    case 1:
      return 'text-yellow-400';
    case 2:
      return 'text-gray-300';
    case 3:
      return 'text-amber-600';
    case 4:
    case 5:
      return 'text-orange-500';
    case 6:
    case 7:
    case 8:
    case 9:
    case 10:
      return 'text-blue-500';
    default:
      return 'text-gray-400';
  }
};

/**
 * Calculates the percentage difference between two scores
 * @param currentScore - Current score
 * @param previousScore - Previous score
 * @returns Percentage difference
 */
export const calculateScoreDifference = (currentScore: number, previousScore: number): number => {
  if (previousScore === 0) return 100;
  return ((currentScore - previousScore) / previousScore) * 100;
};

/**
 * Formats a date relative to now (e.g., "2 hours ago", "yesterday")
 * @param dateString - ISO date string
 * @returns Formatted relative date string
 */
export const formatRelativeDate = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffMinutes = Math.ceil(diffTime / (1000 * 60));
  const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffMinutes < 60) {
    return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
  }
  if (diffHours < 24) {
    return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  }
  if (diffDays === 1) {
    return 'Yesterday';
  }
  if (diffDays <= 7) {
    return `${diffDays} days ago`;
  }
  if (diffDays <= 30) {
    const weeks = Math.ceil(diffDays / 7);
    return `${weeks} week${weeks !== 1 ? 's' : ''} ago`;
  }
  if (diffDays <= 365) {
    const months = Math.ceil(diffDays / 30);
    return `${months} month${months !== 1 ? 's' : ''} ago`;
  }
  
  return date.toLocaleDateString();
};
