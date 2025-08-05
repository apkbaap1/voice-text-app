// Voice to Text App JavaScript
class VoiceToTextApp {
    constructor() {
        this.recognition = null;
        this.isRecording = false;
        this.isPaused = false;
        this.finalTranscript = '';
        this.interimTranscript = '';
        
        this.initializeElements();
        this.initializeSpeechRecognition();
        this.bindEvents();
        this.updateCounts();
    }
    
    initializeElements() {
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.languageSelect = document.getElementById('language');
        this.transcript = document.getElementById('transcript');
        this.statusIndicator = document.getElementById('statusIndicator');
        this.statusText = document.getElementById('statusText');
        this.wordCount = document.getElementById('wordCount');
        this.charCount = document.getElementById('charCount');
        this.clearBtn = document.getElementById('clearBtn');
        this.copyBtn = document.getElementById('copyBtn');
        this.saveBtn = document.getElementById('saveBtn');
        this.shareBtn = document.getElementById('shareBtn');
        this.errorMessage = document.getElementById('errorMessage');
    }
    
    initializeSpeechRecognition() {
        // Check for browser support
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            this.showError();
            return;
        }
        
        this.recognition = new SpeechRecognition();
        this.setupRecognitionProperties();
        this.setupRecognitionEvents();
    }
    
    setupRecognitionProperties() {
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = this.languageSelect.value;
        this.recognition.maxAlternatives = 1;
    }
    
    setupRecognitionEvents() {
        this.recognition.onstart = () => {
            this.isRecording = true;
            this.updateUI();
            this.updateStatus('Listening...', 'recording');
        };
        
        this.recognition.onresult = (event) => {
            this.processResults(event);
        };
        
        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            this.handleError(event.error);
        };
        
        this.recognition.onend = () => {
            if (!this.isPaused) {
                this.isRecording = false;
                this.updateUI();
                this.updateStatus('Ready to record', 'ready');
            }
        };
    }
    
    processResults(event) {
        let interimTranscript = '';
        let finalTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            
            if (event.results[i].isFinal) {
                finalTranscript += transcript;
            } else {
                interimTranscript += transcript;
            }
        }
        
        this.finalTranscript += finalTranscript;
        this.interimTranscript = interimTranscript;
        
        this.displayTranscript();
        this.updateCounts();
        this.autoSave();
    }
    
    displayTranscript() {
        const placeholder = this.transcript.querySelector('.placeholder');
        if (placeholder) {
            placeholder.remove();
        }
        
        const finalSpan = document.createElement('span');
        finalSpan.className = 'final';
        finalSpan.textContent = this.finalTranscript;
        
        const interimSpan = document.createElement('span');
        interimSpan.className = 'interim';
        interimSpan.textContent = this.interimTranscript;
        
        this.transcript.innerHTML = '';
        this.transcript.appendChild(finalSpan);
        this.transcript.appendChild(interimSpan);
        
        // Auto-scroll to bottom
        this.transcript.scrollTop = this.transcript.scrollHeight;
    }
    
    bindEvents() {
        this.startBtn.addEventListener('click', () => this.startRecording());
        this.pauseBtn.addEventListener('click', () => this.pauseRecording());
        this.stopBtn.addEventListener('click', () => this.stopRecording());
        this.languageSelect.addEventListener('change', () => this.changeLanguage());
        this.clearBtn.addEventListener('click', () => this.clearTranscript());
        this.copyBtn.addEventListener('click', () => this.copyToClipboard());
        this.saveBtn.addEventListener('click', () => this.saveAsFile());
        this.shareBtn.addEventListener('click', () => this.shareText());
        
        // Auto-update counts when transcript is edited
        this.transcript.addEventListener('input', () => {
            this.updateCounts();
            this.autoSave();
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key) {
                    case ' ':
                        e.preventDefault();
                        this.toggleRecording();
                        break;
                    case 'c':
                        if (e.shiftKey) {
                            e.preventDefault();
                            this.clearTranscript();
                        }
                        break;
                    case 's':
                        e.preventDefault();
                        this.saveAsFile();
                        break;
                }
            }
        });
    }
    
    startRecording() {
        if (!this.recognition) return;
        
        try {
            this.setupRecognitionProperties();
            this.recognition.start();
            this.isPaused = false;
        } catch (error) {
            console.error('Error starting recognition:', error);
            this.handleError('start-error');
        }
    }
    
    pauseRecording() {
        if (!this.recognition || !this.isRecording) return;
        
        this.recognition.stop();
        this.isPaused = true;
        this.updateStatus('Paused', 'paused');
        this.updateUI();
    }
    
    stopRecording() {
        if (!this.recognition) return;
        
        this.recognition.stop();
        this.isRecording = false;
        this.isPaused = false;
        this.updateStatus('Ready to record', 'ready');
        this.updateUI();
    }
    
    toggleRecording() {
        if (this.isRecording) {
            this.stopRecording();
        } else {
            this.startRecording();
        }
    }
    
    changeLanguage() {
        if (this.recognition) {
            this.recognition.lang = this.languageSelect.value;
        }
        
        if (this.isRecording) {
            this.stopRecording();
            setTimeout(() => this.startRecording(), 100);
        }
    }
    
    updateUI() {
        // Update button states
        this.startBtn.disabled = this.isRecording;
        this.pauseBtn.disabled = !this.isRecording;
        this.stopBtn.disabled = !this.isRecording && !this.isPaused;
        
        // Update button appearance
        if (this.isRecording) {
            this.startBtn.classList.add('recording');
            this.startBtn.innerHTML = '<i class="fas fa-microphone"></i><span>Recording...</span>';
        } else {
            this.startBtn.classList.remove('recording');
            this.startBtn.innerHTML = '<i class="fas fa-microphone"></i><span>Start Recording</span>';
        }
    }
    
    updateStatus(text, type) {
        this.statusText.textContent = text;
        this.statusIndicator.className = `status-indicator ${type}`;
    }
    
    updateCounts() {
        const text = this.getFullText();
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        const chars = text.length;
        
        this.wordCount.textContent = words;
        this.charCount.textContent = chars;
    }
    
    getFullText() {
        return this.transcript.textContent || '';
    }
    
    clearTranscript() {
        if (confirm('Are you sure you want to clear the transcript?')) {
            this.finalTranscript = '';
            this.interimTranscript = '';
            this.transcript.innerHTML = '<span class="placeholder">Your speech will appear here...</span>';
            this.updateCounts();
            localStorage.removeItem('voiceToTextTranscript');
        }
    }
    
    async copyToClipboard() {
        const text = this.getFullText();
        
        if (!text.trim()) {
            this.showNotification('Nothing to copy!', 'warning');
            return;
        }
        
        try {
            await navigator.clipboard.writeText(text);
            this.showNotification('Text copied to clipboard!', 'success');
        } catch (error) {
            // Fallback for older browsers
            this.fallbackCopyToClipboard(text);
        }
    }
    
    fallbackCopyToClipboard(text) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.select();
        
        try {
            document.execCommand('copy');
            this.showNotification('Text copied to clipboard!', 'success');
        } catch (error) {
            this.showNotification('Failed to copy text', 'error');
        }
        
        document.body.removeChild(textArea);
    }
    
    saveAsFile() {
        const text = this.getFullText();
        
        if (!text.trim()) {
            this.showNotification('Nothing to save!', 'warning');
            return;
        }
        
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `transcript_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showNotification('File saved successfully!', 'success');
    }
    
    async shareText() {
        const text = this.getFullText();
        
        if (!text.trim()) {
            this.showNotification('Nothing to share!', 'warning');
            return;
        }
        
        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'Voice to Text Transcript',
                    text: text
                });
                this.showNotification('Text shared successfully!', 'success');
            } catch (error) {
                if (error.name !== 'AbortError') {
                    this.copyToClipboard();
                }
            }
        } else {
            this.copyToClipboard();
        }
    }
    
    autoSave() {
        const text = this.getFullText();
        if (text.trim()) {
            localStorage.setItem('voiceToTextTranscript', text);
        }
    }
    
    loadAutoSaved() {
        const saved = localStorage.getItem('voiceToTextTranscript');
        if (saved && saved.trim()) {
            this.transcript.innerHTML = '';
            const span = document.createElement('span');
            span.className = 'final';
            span.textContent = saved;
            this.transcript.appendChild(span);
            this.finalTranscript = saved;
            this.updateCounts();
        }
    }
    
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${this.getNotificationIcon(type)}"></i>
            <span>${message}</span>
        `;
        
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '15px 20px',
            borderRadius: '10px',
            color: 'white',
            fontWeight: '600',
            zIndex: '10000',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            minWidth: '250px',
            backgroundColor: this.getNotificationColor(type),
            transform: 'translateX(100%)',
            transition: 'transform 0.3s ease'
        });
        
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
    
    getNotificationIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || icons.info;
    }
    
    getNotificationColor(type) {
        const colors = {
            success: '#4caf50',
            error: '#f44336',
            warning: '#ff9800',
            info: '#2196f3'
        };
        return colors[type] || colors.info;
    }
    
    handleError(errorType) {
        let message = 'An error occurred during speech recognition.';
        
        switch (errorType) {
            case 'no-speech':
                message = 'No speech detected. Please try again.';
                break;
            case 'audio-capture':
                message = 'Microphone access denied or unavailable.';
                break;
            case 'not-allowed':
                message = 'Microphone permission denied. Please allow microphone access.';
                break;
            case 'network':
                message = 'Network error. Please check your internet connection.';
                break;
            case 'start-error':
                message = 'Could not start speech recognition. Please try again.';
                break;
        }
        
        this.showNotification(message, 'error');
        this.isRecording = false;
        this.isPaused = false;
        this.updateUI();
        this.updateStatus('Error occurred', 'error');
    }
    
    showError() {
        this.errorMessage.hidden = false;
        this.startBtn.disabled = true;
        this.pauseBtn.disabled = true;
        this.stopBtn.disabled = true;
    }
    
    init() {
        // Load any auto-saved content
        this.loadAutoSaved();
        
        // Request microphone permission on user interaction
        document.addEventListener('click', () => {
            if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                navigator.mediaDevices.getUserMedia({ audio: true })
                    .then(() => {
                        console.log('Microphone access granted');
                    })
                    .catch((error) => {
                        console.warn('Microphone access denied:', error);
                    });
            }
        }, { once: true });
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const app = new VoiceToTextApp();
    app.init();
    
    // Add fade-in animation to container
    document.querySelector('.container').classList.add('fade-in');
});

// Service Worker registration for PWA capabilities (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then((registration) => {
                console.log('SW registered: ', registration);
            })
            .catch((registrationError) => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}
