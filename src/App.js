import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import './App.css';

function App() {
  const [showSuccess, setShowSuccess] = useState(false);
  const [noButtonPosition, setNoButtonPosition] = useState({ x: 70, y: 50 });
  const [loveMeter, setLoveMeter] = useState(0);
  const [isTouching, setIsTouching] = useState(false);
  const [showNoButton, setShowNoButton] = useState(true); // New state for No button visibility
  
  const yesBtnRef = useRef(null);
  const noBtnRef = useRef(null);
  const pageLoadTime = useRef(Date.now());
  const moveTimeoutRef = useRef(null);

  // Your Discord Webhook URL (replace with yours)
  const DISCORD_WEBHOOK = 'https://discord.com/api/webhooks/1471971074890797070/I4UhyRvwrZYVZMhhJ84ftPgIt9Xh4LvLvT2WrBY_mLKdArlbtsYMo2HL8Ug7hF0SVH-1';

  // Track YES click
  const trackYesClick = async () => {
    const clickData = {
      timestamp: new Date().toISOString(),
      readableTime: new Date().toLocaleString(),
      timeSpent: Math.floor((Date.now() - pageLoadTime.current) / 1000) + ' seconds',
      loveMeter: loveMeter,
      device: getDeviceInfo(),
      screenSize: `${window.innerWidth}x${window.innerHeight}`,
      url: window.location.href
    };

    localStorage.setItem('valentine_yes_data', JSON.stringify(clickData));

    try {
      await fetch(DISCORD_WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: '💘 **SOMEONE SAID YES!** 💘',
          embeds: [{
            title: '💕 Valentine Victory!',
            color: 0xff69b4,
            fields: [
              { name: '📅 Time', value: clickData.readableTime, inline: true },
              { name: '❤️ Love Meter', value: `${clickData.loveMeter}%`, inline: true },
              { name: '📱 Device', value: clickData.device, inline: true }
            ],
            timestamp: clickData.timestamp
          }]
        })
      });
    } catch (error) {
      console.log('Discord webhook failed:', error);
    }
  };

  const getDeviceInfo = () => {
    const ua = navigator.userAgent;
    if (ua.includes('iPhone')) return '📱 iPhone';
    if (ua.includes('iPad')) return '📱 iPad';
    if (ua.includes('Android')) return '📱 Android';
    return '💻 Desktop';
  };

  // Floating hearts background
  useEffect(() => {
    const heartBg = document.createElement('div');
    heartBg.className = 'heart-bg';
    const icons = ['❤️', '💖', '💗', '💘', '💝', '💕'];
    for (let i = 0; i < 20; i++) {
      const span = document.createElement('span');
      span.textContent = icons[Math.floor(Math.random() * icons.length)];
      span.style.left = Math.random() * 100 + '%';
      span.style.animationDuration = (8 + Math.random() * 12) + 's';
      span.style.fontSize = (1 + Math.random() * 2.5) + 'rem';
      span.style.animationDelay = (Math.random() * -10) + 's';
      heartBg.appendChild(span);
    }
    document.body.appendChild(heartBg);
    return () => {
      document.body.removeChild(heartBg);
    };
  }, []);

  // Love meter increases over time
  useEffect(() => {
    const interval = setInterval(() => {
      setLoveMeter(prev => Math.min(prev + 2, 100));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Function to move No button away from cursor/touch
  const moveButtonAway = useCallback((mouseX, mouseY) => {
    if (showSuccess || !showNoButton || !noBtnRef.current || !yesBtnRef.current) return;

    const noBtn = noBtnRef.current.getBoundingClientRect();
    const yesBtn = yesBtnRef.current.getBoundingClientRect();
    
    // Get button center
    const buttonCenterX = noBtn.left + noBtn.width / 2;
    const buttonCenterY = noBtn.top + noBtn.height / 2;
    
    // Calculate distance from cursor to No button
    const distance = Math.sqrt(
      Math.pow(mouseX - buttonCenterX, 2) + 
      Math.pow(mouseY - buttonCenterY, 2)
    );

    // If cursor is close to No button, make it run!
    if (distance < 180) {
      setIsTouching(true);
      
      // Calculate direction AWAY from cursor
      const angle = Math.atan2(mouseY - buttonCenterY, mouseX - buttonCenterX);
      
      // Move in opposite direction of cursor
      let newX = (buttonCenterX / window.innerWidth) * 100 - Math.cos(angle) * 30;
      let newY = (buttonCenterY / window.innerHeight) * 100 - Math.sin(angle) * 30;
      
      // Add lots of randomness for unpredictable movement
      newX += (Math.random() - 0.5) * 40;
      newY += (Math.random() - 0.5) * 40;
      
      // Calculate Yes button position (as percentages)
      const yesX = (yesBtn.left / window.innerWidth) * 100;
      const yesY = (yesBtn.top / window.innerHeight) * 100;
      const minDistance = 25;
      
      // Check if new position is too close to Yes button
      const distToYes = Math.sqrt(
        Math.pow(newX - yesX, 2) + 
        Math.pow(newY - yesY, 2)
      );
      
      // If too close to Yes button, push it further away
      if (distToYes < minDistance) {
        const pushAngle = Math.atan2(newY - yesY, newX - yesX);
        newX = yesX + Math.cos(pushAngle) * minDistance * 1.5;
        newY = yesY + Math.sin(pushAngle) * minDistance * 1.5;
      }
      
      // Allow movement ANYWHERE on the screen but keep button fully visible
      newX = Math.min(90, Math.max(10, newX));
      newY = Math.min(85, Math.max(15, newY));
      
      setNoButtonPosition({ x: newX, y: newY });
      
      // Clear previous timeout
      if (moveTimeoutRef.current) {
        clearTimeout(moveTimeoutRef.current);
      }
      
      // Reset touching state after a delay
      moveTimeoutRef.current = setTimeout(() => {
        setIsTouching(false);
      }, 200);
    }
  }, [showSuccess, showNoButton]);

  // Handle mouse movement (DESKTOP)
  const handleMouseMove = useCallback((e) => {
    moveButtonAway(e.clientX, e.clientY);
  }, [moveButtonAway]);

  // Handle touch movement (MOBILE)
  const handleTouchMove = useCallback((e) => {
    e.preventDefault(); // CRITICAL: Prevent scrolling
    e.stopPropagation();
    
    const touch = e.touches[0];
    if (touch) {
      moveButtonAway(touch.clientX, touch.clientY);
    }
  }, [moveButtonAway]);

  // Handle touch start - trigger movement immediately
  const handleTouchStart = useCallback((e) => {
    e.preventDefault(); // CRITICAL: Prevent default touch behavior
    e.stopPropagation();
    
    if (showSuccess) return;
    
    const touch = e.touches[0];
    if (!touch) return;
    
    // Check if touching Yes button
    const yesBtn = yesBtnRef.current?.getBoundingClientRect();
    if (yesBtn) {
      if (touch.clientX >= yesBtn.left && touch.clientX <= yesBtn.right &&
          touch.clientY >= yesBtn.top && touch.clientY <= yesBtn.bottom) {
        // It's a Yes button touch - let it through
        return;
      }
    }
    
    // For anywhere else, trigger immediate flee
    moveButtonAway(touch.clientX, touch.clientY);
  }, [moveButtonAway, showSuccess]);

  // Prevent all scrolling and zooming on mobile
  useEffect(() => {
    // Disable body scroll
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.width = '100%';
    document.body.style.height = '100%';
    document.body.style.touchAction = 'none'; // CRITICAL for mobile
    
    // Add listeners for both mobile and desktop
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchstart', handleTouchStart, { passive: false });
    
    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.height = '';
      document.body.style.touchAction = '';
      
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchstart', handleTouchStart);
      
      if (moveTimeoutRef.current) {
        clearTimeout(moveTimeoutRef.current);
      }
    };
  }, [handleMouseMove, handleTouchMove, handleTouchStart]);

  // Handle Yes click/touch
  const handleYesClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Hide the No button immediately
    setShowNoButton(false);
    
    // Massive confetti celebration
    const count = window.innerWidth < 600 ? 100 : 200;
    
    confetti({
      particleCount: count,
      spread: 100,
      origin: { y: 0.6 },
      colors: ['#ff4d6d', '#ff8a9f', '#ffb6c1', '#ffffff']
    });

    // Multiple bursts
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        confetti({
          particleCount: 30,
          angle: 60 + i * 60,
          spread: 55,
          origin: { x: 0.2 + i * 0.3, y: 0.6 },
          colors: ['#ff4d6d', '#ff8a9f', '#ffb6c1']
        });
      }, i * 150);
    }

    trackYesClick();
    setShowSuccess(true);
  };

  return (
    <div className="app" onContextMenu={(e) => e.preventDefault()}>
      {/* Love Meter */}
      <div className="love-meter">
        <div className="love-meter-fill" style={{ width: `${loveMeter}%` }}>
          <span className="love-meter-text">❤️ {loveMeter}%</span>
        </div>
      </div>

      {/* No Button - Only show if showNoButton is true */}
      {showNoButton && (
        <button
          ref={noBtnRef}
          className={`btn btn-no ${isTouching ? 'panicking' : ''}`}
          style={{
            position: 'fixed',
            left: `${noButtonPosition.x}%`,
            top: `${noButtonPosition.y}%`,
            transform: 'translate(-50%, -50%)',
            zIndex: 9999
          }}
        >
          No 😈
        </button>
      )}

      {/* Card Container - Yes button inside here */}
      <div className="card">
        {!showSuccess ? (
          <div className="game-section">
            <h1 className="mobile-title">be my<br />valyntine? 💘</h1>
            
            {/* Teddy bear */}
            <div className="teddy-bear">
              <span className="bear-emoji">🧸</span>
              <span className="bear-message">click Yes! 🥺</span>
            </div>

            <div className="sub">
              <span className="sparkle">✨</span> 
              yes or no? (no runs away!)
              <span className="sparkle">✨</span>
            </div>

            <div className="button-panel">
              <button
                ref={yesBtnRef}
                className="btn btn-yes"
                onClick={handleYesClick}
                onTouchEnd={handleYesClick}
              >
                Yes 💕
              </button>
            </div>

            {/* Hint */}
            <div className="hint">
              <span className="hint-icon">👉</span> 
              Try to catch the No button!
              <span className="hint-icon">👈</span>
            </div>
          </div>
        ) : (
          <div className="success-section">
            <div className="big-heart">❤️🔥</div>
            <div className="love-text">yay! 💕</div>
            <div className="message">
              you're my valentine!<br />
              💘💖💗
            </div>
            
            <div className="couple-emoji">
              <span className="bounce">🥰</span>
              <span className="heart-beat">❤️</span>
              <span className="bounce">😍</span>
            </div>

            {/* GIF and message */}
            <div className="gif-container">
              <img 
                src="https://media.giphy.com/media/v1.Y2lkPWVjZjA1ZTQ3dTc4Y2ZrdWQ0dDJvcnM5c2ZtenhuYTFucjd6NGNkd3VoajhsMm43dSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/sc54SIQ5QekyhMvat9/giphy.gif" 
                alt="Flowing hearts" 
                className="valentine-gif"
                loading="lazy"
              />
            </div>
            <p className="extra-message">You're my everything! 💖</p>
            
            <div className="success-emoji">
              💕 💞 💓 💗
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App; 