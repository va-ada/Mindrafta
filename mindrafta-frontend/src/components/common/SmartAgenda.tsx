import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import './SmartAgenda.css';

interface Suggestion {
    icon: string;
    action: string;
    priority: 'high' | 'medium' | 'low';
    link: string;
}

interface DailyByte {
    title: string;
    content: string;
    source: string | null;
}

interface SmartAgendaProps {
    focus: string;
    suggestions: Suggestion[];
    dailyByte: DailyByte;
    streak: number;
}

const SmartAgenda: React.FC<SmartAgendaProps> = ({ focus, suggestions, dailyByte, streak }) => {
    return (
        <motion.div
            className="smart-agenda"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
        >
            <div className="agenda-header">
                <h2>🎯 Today's Focus</h2>
                {streak > 0 && (
                    <div className="streak-badge">
                        <span className="fire">🔥</span>
                        <span className="streak-count">{streak}</span>
                    </div>
                )}
            </div>

            <p className="focus-message">{focus}</p>

            {/* Suggestions */}
            <div className="suggestions-list">
                {suggestions.map((suggestion, index) => (
                    <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 + index * 0.1 }}
                    >
                        <Link to={suggestion.link} className={`suggestion-item priority-${suggestion.priority}`}>
                            <span className="suggestion-icon">{suggestion.icon}</span>
                            <span className="suggestion-action">{suggestion.action}</span>
                            <span className="suggestion-arrow">→</span>
                        </Link>
                    </motion.div>
                ))}
            </div>

            {/* Daily Byte */}
            {dailyByte && (
                <motion.div
                    className="daily-byte"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 }}
                >
                    <h3>{dailyByte.title}</h3>
                    <p>{dailyByte.content}</p>
                </motion.div>
            )}
        </motion.div>
    );
};

export default SmartAgenda;
