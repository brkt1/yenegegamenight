import { motion } from 'framer-motion';
import React, { Suspense, useCallback, useContext, useEffect, useState } from 'react';
import { FaClock, FaExclamationTriangle } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import type { TimeContextType } from '../../@types/app';
import { TimeContext } from '../../App.tsx';
import { TimeService } from '../../services/timeService';
const ThankYou = React.lazy(() => import('../utility/ThankYou'));

const registerServiceWorker = async () => {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register('/service-worker.js', { 
        scope: './', 
        type: 'module' 
      });
      
      
      if (registration.installing) {
        
      } else if (registration.waiting) {
        
      } else if (registration.active) {
        
      }
    } catch (error) {
      console.error('Service Worker registration failed:', error);
    }
  }
};

const GameTimer = () => {
  const context = useContext(TimeContext) as TimeContextType;
  const { formatTime } = context;
  const [remainingTime, setRemainingTime] = useState(0);
  const [isExpired, setIsExpired] = useState(false);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [sessionDuration, setSessionDuration] = useState(0);

  // Calculate progress percentage based on actual session duration
  const progressPercentage = sessionDuration > 0 ? (remainingTime / sessionDuration) * 100 : 0;
  const navigate = useNavigate();

  // Subscribe to TimeService updates
  useEffect(() => {
    const unsubscribe = TimeService.subscribe((state) => {
      setRemainingTime(state.remainingTime);
      setIsExpired(state.isExpired);
      setIsTimerActive(state.isActive);
      // Set session duration from TimeService
      setSessionDuration(state.duration || 0);
    });
    return () => unsubscribe();
  }, []);

  // Load timer state from sessionStorage on component mount
  useEffect(() => {
    // TimeService state is managed by sessionStore, so GameTimer just observes it.
    // The initial state will be set by the sessionStore's subscription to TimeService.
    // No direct loading needed here.

    // If timer was active and now expired, show thank you
    if (isTimerActive && isExpired) {
      navigate('/thank-you'); // or show the ThankYou component directly
    }
  }, [navigate, isTimerActive, isExpired]);

  const handleVisibilityChange = useCallback(() => {
    if (document.hidden && remainingTime > 0 && isTimerActive) {
      navigate('/');
    }
  }, [remainingTime, isTimerActive, navigate]);

  useEffect(() => {
    registerServiceWorker();

    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      const messageHandler = (event: MessageEvent) => {
        if (event.data.type === 'TIMER_UPDATE') {
          // TimeService is already globally managing state, so no direct update needed here
          // The subscription in the other useEffect will handle state updates
        }
      };
      navigator.serviceWorker.addEventListener('message', messageHandler);
      return () => {
        navigator.serviceWorker.removeEventListener('message', messageHandler);
      };
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleVisibilityChange);
    };
  }, [handleVisibilityChange]);

  if (isExpired) {
    return (
      <div className="fixed inset-0 z-50">
        <Suspense fallback={<div>Loading...</div>}>
          <ThankYou />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="fixed top-4 right-4 z-40 bg-white rounded-2xl shadow-2xl border-2 border-orange-200 p-4 min-w-[200px]">
      {/* Header with No-Pause Warning */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <FaClock className="text-orange-600 text-lg" />
          <h3 className="font-bold text-gray-800 text-sm">Game Timer</h3>
        </div>
        <div className="flex items-center gap-1 text-orange-600 text-xs">
          <FaExclamationTriangle />
          <span>No Pause</span>
        </div>
      </div>

      {/* Timer Display */}
      <div className="text-center mb-3">
        <div className="text-2xl font-bold text-gray-800 mb-1">
          {formatTime(remainingTime)}
        </div>
        <div className="text-xs text-gray-500">
          Time Remaining
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-3 mb-3">
        <motion.div 
          initial={{ width: '100%' }}
          animate={{ width: `${progressPercentage}%` }}
          transition={{ duration: 1 }}
          className={`h-3 rounded-full ${
            progressPercentage > 50 ? 'bg-green-500' : 
            progressPercentage > 20 ? 'bg-yellow-500' : 'bg-red-500'
          }`}
        />
      </div>

      {/* No-Pause Notice */}
      <div className="bg-orange-50 border border-orange-200 rounded-lg p-2 text-center">
        <div className="text-xs text-orange-700 font-medium">
          ⚠️ Timer cannot be paused
        </div>
        <div className="text-xs text-orange-600 mt-1">
          Game continues even if you navigate away
        </div>
      </div>

      {/* Time Status */}
      <div className="mt-3 text-center">
        <div className="text-xs text-gray-500 mb-1">Session Status</div>
        <div className={`text-sm font-semibold ${
          progressPercentage > 50 ? 'text-green-600' : 
          progressPercentage > 20 ? 'text-yellow-600' : 'text-red-600'
        }`}>
          {progressPercentage > 50 ? '🟢 Active' : 
           progressPercentage > 20 ? '🟡 Warning' : '🔴 Critical'}
        </div>
      </div>
    </div>
  );
};

export default GameTimer;