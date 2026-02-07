import React, { useState } from 'react';
import './DualView.css';

interface DualViewProps {
    analyticalData: any;
    pedagogicalData: string;
    combinedData?: any;
    isLoading?: boolean;
    error?: string | null;
    onClose?: () => void;
}

const DualView: React.FC<DualViewProps> = ({
    analyticalData,
    pedagogicalData,
    isLoading = false,
    error = null,
    onClose
}) => {
    const [activeView, setActiveView] = useState<'analytical' | 'pedagogical' | 'split'>('split');
    const [copySuccess, setCopySuccess] = useState<string>('');
    const [saveSuccess, setSaveSuccess] = useState<string>('');

    // Copy to clipboard function
    const handleCopy = async (type: 'analytical' | 'pedagogical' | 'all') => {
        let textToCopy = '';

        if (type === 'analytical' || type === 'all') {
            textToCopy += '## Structured Analysis\n\n';
            if (analyticalData.summary) {
                textToCopy += `### Summary\n${analyticalData.summary}\n\n`;
            }
            if (analyticalData.key_definitions?.length > 0) {
                textToCopy += '### Key Definitions\n';
                analyticalData.key_definitions.forEach((item: any) => {
                    textToCopy += `- **${item.term || item.name}**: ${item.definition || item.value}\n`;
                });
                textToCopy += '\n';
            }
            if (analyticalData.structure_outline?.length > 0) {
                textToCopy += '### Structure\n';
                analyticalData.structure_outline.forEach((item: string) => {
                    textToCopy += `${item}\n`;
                });
            }
        }

        if (type === 'pedagogical' || type === 'all') {
            textToCopy += '\n---\n\n## Mentor\'s Explanation\n\n';
            textToCopy += pedagogicalData;
        }

        try {
            await navigator.clipboard.writeText(textToCopy);
            setCopySuccess(`${type === 'all' ? 'All content' : type} copied!`);
            setTimeout(() => setCopySuccess(''), 2000);
        } catch (err) {
            setCopySuccess('Failed to copy');
        }
    };

    // Export as file
    const handleExport = (format: 'txt' | 'md' | 'json') => {
        let content = '';
        let filename = `study-notes-${new Date().toISOString().slice(0, 10)}`;
        let mimeType = 'text/plain';

        if (format === 'json') {
            content = JSON.stringify({
                analytical: analyticalData,
                pedagogical: pedagogicalData,
                exportedAt: new Date().toISOString()
            }, null, 2);
            filename += '.json';
            mimeType = 'application/json';
        } else if (format === 'md') {
            content = `# AI Study Notes\n\n`;
            content += `*Generated on ${new Date().toLocaleDateString()}*\n\n`;
            content += `## 📊 Structured Analysis\n\n`;
            if (analyticalData.summary) content += `### Summary\n${analyticalData.summary}\n\n`;
            if (analyticalData.key_definitions?.length > 0) {
                content += `### Key Definitions\n`;
                analyticalData.key_definitions.forEach((item: any) => {
                    content += `- **${item.term || item.name}**: ${item.definition || item.value}\n`;
                });
                content += '\n';
            }
            content += `---\n\n## 🎓 Mentor's Explanation\n\n${pedagogicalData}`;
            filename += '.md';
            mimeType = 'text/markdown';
        } else {
            content = `AI Study Notes - ${new Date().toLocaleDateString()}\n\n`;
            content += `STRUCTURED ANALYSIS\n${'='.repeat(40)}\n\n`;
            if (analyticalData.summary) content += `Summary:\n${analyticalData.summary}\n\n`;
            if (analyticalData.key_definitions?.length > 0) {
                content += `Key Definitions:\n`;
                analyticalData.key_definitions.forEach((item: any) => {
                    content += `• ${item.term || item.name}: ${item.definition || item.value}\n`;
                });
            }
            content += `\n\nMENTOR'S EXPLANATION\n${'='.repeat(40)}\n\n${pedagogicalData}`;
            filename += '.txt';
        }

        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        setSaveSuccess(`Exported as ${format.toUpperCase()}!`);
        setTimeout(() => setSaveSuccess(''), 2000);
    };

    // Loading state
    if (isLoading) {
        return (
            <div className="dual-view-container loading-state">
                <div className="loading-spinner-large"></div>
                <p className="loading-text">AI is analyzing your content...</p>
                <p className="loading-subtext">This may take 10-30 seconds</p>
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div className="dual-view-container error-state">
                <div className="error-icon">⚠️</div>
                <h3>Analysis Failed</h3>
                <p className="error-message">{error}</p>
                <button className="retry-btn" onClick={onClose}>
                    Close & Try Again
                </button>
            </div>
        );
    }

    return (
        <div className="dual-view-container">
            {/* Success notifications */}
            {copySuccess && <div className="success-toast">{copySuccess}</div>}
            {saveSuccess && <div className="success-toast">{saveSuccess}</div>}

            {/* Action Bar */}
            <div className="dual-view-actions">
                <div className="action-group">
                    <button onClick={() => handleCopy('all')} className="action-btn" title="Copy all">
                        📋 Copy All
                    </button>
                    <button onClick={() => handleCopy('analytical')} className="action-btn small" title="Copy structured">
                        📊
                    </button>
                    <button onClick={() => handleCopy('pedagogical')} className="action-btn small" title="Copy explanation">
                        🎓
                    </button>
                </div>
                <div className="action-group">
                    <button onClick={() => handleExport('md')} className="action-btn" title="Export Markdown">
                        💾 Save .md
                    </button>
                    <button onClick={() => handleExport('txt')} className="action-btn small" title="Export Text">
                        .txt
                    </button>
                    <button onClick={() => handleExport('json')} className="action-btn small" title="Export JSON">
                        .json
                    </button>
                </div>
                {onClose && (
                    <button onClick={onClose} className="action-btn close-btn" title="Close">
                        ✕
                    </button>
                )}
            </div>

            {/* View Toggle */}
            <div className="dual-view-controls">
                <button
                    className={`view-btn ${activeView === 'analytical' ? 'active' : ''}`}
                    onClick={() => setActiveView('analytical')}
                >
                    🔍 Structured Facts
                </button>
                <button
                    className={`view-btn ${activeView === 'split' ? 'active' : ''}`}
                    onClick={() => setActiveView('split')}
                >
                    ⚖️ Dual View
                </button>
                <button
                    className={`view-btn ${activeView === 'pedagogical' ? 'active' : ''}`}
                    onClick={() => setActiveView('pedagogical')}
                >
                    🎓 Mentor Explainer
                </button>
            </div>

            <div className={`content-area ${activeView}`}>

                {/* Analytical Pane (Left) */}
                {(activeView === 'analytical' || activeView === 'split') && (
                    <div className="pane analytical-pane">
                        <h3>Structured Analysis</h3>
                        <div className="json-render">
                            {analyticalData.summary && (
                                <div className="section">
                                    <h4>Summary</h4>
                                    <p>{analyticalData.summary}</p>
                                </div>
                            )}

                            {analyticalData.key_definitions && analyticalData.key_definitions.length > 0 && (
                                <div className="section">
                                    <h4>Key Definitions</h4>
                                    <ul>
                                        {analyticalData.key_definitions.map((item: any, index: number) => (
                                            <li key={index}>
                                                <strong>{item.term || item.name || `Term ${index + 1}`}:</strong>{' '}
                                                {item.definition || item.value || JSON.stringify(item)}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {analyticalData.components && analyticalData.components.length > 0 && (
                                <div className="section">
                                    <h4>Components</h4>
                                    <ul>
                                        {analyticalData.components.map((item: string, index: number) => (
                                            <li key={index}>{item}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {analyticalData.applications && analyticalData.applications.length > 0 && (
                                <div className="section">
                                    <h4>Applications</h4>
                                    <ul>
                                        {analyticalData.applications.map((item: string, index: number) => (
                                            <li key={index}>{item}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {analyticalData.advantages && analyticalData.advantages.length > 0 && (
                                <div className="section">
                                    <h4>✅ Advantages</h4>
                                    <ul>
                                        {analyticalData.advantages.map((item: string, index: number) => (
                                            <li key={index}>{item}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {analyticalData.disadvantages && analyticalData.disadvantages.length > 0 && (
                                <div className="section">
                                    <h4>❌ Disadvantages</h4>
                                    <ul>
                                        {analyticalData.disadvantages.map((item: string, index: number) => (
                                            <li key={index}>{item}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {analyticalData.important_dates && Object.keys(analyticalData.important_dates).length > 0 && (
                                <div className="section">
                                    <h4>Important Dates</h4>
                                    <ul>
                                        {Object.entries(analyticalData.important_dates).map(([date, event]: [string, any]) => (
                                            <li key={date}><strong>{date}:</strong> {event}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {analyticalData.structure_outline && analyticalData.structure_outline.length > 0 && (
                                <div className="section">
                                    <h4>Structure Outline</h4>
                                    <ul className="outline-list">
                                        {analyticalData.structure_outline.map((item: string, index: number) => (
                                            <li key={index}>{item}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {/* Fallback if JSON parsing failed or structure is different */}
                            {!analyticalData.summary && !analyticalData.key_definitions && (
                                <pre>{JSON.stringify(analyticalData, null, 2)}</pre>
                            )}
                        </div>
                    </div>
                )}

                {/* Pedagogical Pane (Right) */}
                {(activeView === 'pedagogical' || activeView === 'split') && (
                    <div className="pane pedagogical-pane">
                        <h3>Mentor's Explanation</h3>
                        <div className="markdown-render">
                            <div dangerouslySetInnerHTML={{ __html: pedagogicalData.replace(/\n/g, '<br/>') }} />
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};

export default DualView;
