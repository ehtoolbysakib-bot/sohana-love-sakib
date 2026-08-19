import React, { useEffect, useState } from 'react';
import { FloatingReaction } from '../types';

interface ReactionOverlayProps {
  reactions: FloatingReaction[];
  onRemoveReaction: (id: string) => void;
}

export const ReactionOverlay: React.FC<ReactionOverlayProps> = ({
  reactions,
  onRemoveReaction,
}) => {
  return (
    <div
      id="floating-reactions-overlay"
      className="fixed inset-0 pointer-events-none z-40 overflow-hidden"
    >
      {reactions.map((reaction) => (
        <FloatingEmojiItem
          key={reaction.id}
          reaction={reaction}
          onComplete={() => onRemoveReaction(reaction.id)}
        />
      ))}
    </div>
  );
};

const FloatingEmojiItem: React.FC<{
  reaction: FloatingReaction;
  onComplete: () => void;
}> = ({ reaction, onComplete }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 2800);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div
      className="absolute bottom-16 flex flex-col items-center animate-float-up"
      style={{
        left: `${reaction.xPosition}%`,
      }}
    >
      <span className="text-4xl sm:text-5xl filter drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)] select-none transform hover:scale-125 transition-transform">
        {reaction.emoji}
      </span>
      {reaction.senderName && (
        <span className="text-[10px] bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-full text-white font-medium mt-1 opacity-80 border border-white/10">
          {reaction.senderName}
        </span>
      )}
    </div>
  );
};
