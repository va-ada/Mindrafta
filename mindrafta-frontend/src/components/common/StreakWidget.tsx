import React from 'react';
import { motion } from 'framer-motion';
import './StreakWidget.css';

interface StreakWidgetProps {
    currentStreak: number;
    longestStreak: number;
    totalXP: number;
    badges?: Array<{ id: string; name: string; description: string }>;
}

const StreakWidget: React.FC<StreakWidgetProps> = ({
    currentStreak,
    longestStreak,
    totalXP,
    badges = []
}) => {
    // Calculate level based on XP (100 XP per level)
    const level = Math.floor(totalXP / 100) + 1;
    const xpToNextLevel = 100 - (totalXP % 100);
    const progressPercent = ((totalXP % 100) / 100) * 100;

    return (
        <motion.div
            className="streak-widget"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
        >
            <div className="streak-header">
                <h3>📊 Your Progress</h3>
            </div>

            <div className="streak-stats">
                {/* Current Streak */}
                <div className="streak-stat streak-fire">
                    <div className="stat-icon">🔥</div>
                    <div className="stat-value">{currentStreak}</div>
                    <div className="stat-label">Day Streak</div>
                </div>

                {/* Level */}
                <div className="streak-stat level">
                    <div className="stat-icon">⭐</div>
                    <div className="stat-value">Lvl {level}</div>
                    <div className="stat-label">{xpToNextLevel} XP to next</div>
                </div>

                {/* Total XP */}
                <div className="streak-stat xp">
                    <div className="stat-icon">💎</div>
                    <div className="stat-value">{totalXP}</div>
                    <div className="stat-label">Total XP</div>
                </div>
            </div>

            {/* XP Progress Bar */}
            <div className="xp-progress-container">
                <div className="xp-progress-label">
                    <span>Level {level}</span>
                    <span>Level {level + 1}</span>
                </div>
                <div className="xp-progress-bar">
                    <motion.div
                        className="xp-progress-fill"
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPercent}%` }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                    />
                </div>
            </div>

            {/* Badges Preview */}
            {badges && badges.length > 0 && (
                <div className="badges-preview">
                    <h4>Recent Badges</h4>
                    <div className="badges-row">
                        {badges.slice(0, 3).map((badge) => (
                            <motion.div
                                key={badge.id}
                                className="badge-item"
                                whileHover={{ scale: 1.1 }}
                                title={badge.description}
                            >
                                {badge.name}
                            </motion.div>
                        ))}
                    </div>
                </div>
            )}

            {/* Longest Streak */}
            {longestStreak > 0 && (
                <div className="longest-streak">
                    🏆 Best: {longestStreak} days
                </div>
            )}
        </motion.div>
    );
};

export default StreakWidget;
