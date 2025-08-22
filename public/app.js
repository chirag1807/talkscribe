class TalkScribe {
    constructor() {
        this.currentResults = null;
        this.mediaRecorder = null;
        this.recordingChunks = [];
        this.recordingStartTime = null;
        this.recordingInterval = null;
        
        this.initializeEventListeners();
        this.checkApiHealth();
    }

    initializeEventListeners() {
        // File upload
        const audioFile = document.getElementById('audioFile');
        const uploadArea = document.getElementById('uploadArea');

        audioFile.addEventListener('change', (e) => {
            e.preventDefault();
            this.handleFileSelect(e);
        });
        
        // Drag and drop
        uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        uploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        uploadArea.addEventListener('drop', (e) => this.handleFileDrop(e));

        // Recording
        const recordBtn = document.getElementById('recordBtn');
        recordBtn.addEventListener('click', (e) => {
            e.preventDefault();
            this.toggleRecording();
        });

        // New analysis button
        const newAnalysisBtn = document.getElementById('newAnalysisBtn');
        if (newAnalysisBtn) {
            newAnalysisBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.startNewAnalysis();
            });
        }

        // Retry button
        const retryBtn = document.getElementById('retryBtn');
        if (retryBtn) {
            retryBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.startNewAnalysis();
            });
        }

        // Upload button click handler
        const uploadBtn = document.getElementById('chooseFileBtn');
        if (uploadBtn) {
            uploadBtn.addEventListener('click', (e) => {
                e.preventDefault();
                document.getElementById('audioFile').click();
            });
        }
    }

    async checkApiHealth() {
        try {
            const response = await fetch('http://localhost:3000/api/health');
            const data = await response.json();
            console.log('API Health:', data);
        } catch (error) {
            console.error('API Health check failed:', error);
            this.showError('Unable to connect to server. Please check your connection.');
        }
    }

    handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('uploadArea').classList.add('dragover');
    }

    handleDragLeave(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('uploadArea').classList.remove('dragover');
    }

    handleFileDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('uploadArea').classList.remove('dragover');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.processAudioFile(files[0]);
        }
    }

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.processAudioFile(file);
        }
    }

    async toggleRecording() {
        if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
            this.stopRecording();
        } else {
            await this.startRecording();
        }
    }

    async startRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.mediaRecorder = new MediaRecorder(stream);
            this.recordingChunks = [];

            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.recordingChunks.push(event.data);
                }
            };

            this.mediaRecorder.onstop = () => {
                const audioBlob = new Blob(this.recordingChunks, { type: 'audio/wav' });
                const audioFile = new File([audioBlob], `recording-${Date.now()}.wav`, { type: 'audio/wav' });
                this.processAudioFile(audioFile);
            };

            this.mediaRecorder.start();
            this.recordingStartTime = Date.now();
            
            // Update UI
            const recordBtn = document.getElementById('recordBtn');
            const recordText = document.getElementById('recordText');
            const recordingInfo = document.getElementById('recordingInfo');
            
            recordBtn.classList.add('recording');
            recordText.textContent = 'Stop Recording';
            recordingInfo.style.display = 'flex';

            // Start timer
            this.recordingInterval = setInterval(() => {
                const elapsed = Date.now() - this.recordingStartTime;
                const minutes = Math.floor(elapsed / 60000);
                const seconds = Math.floor((elapsed % 60000) / 1000);
                document.getElementById('recordingTime').textContent = 
                    `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            }, 1000);

        } catch (error) {
            console.error('Error starting recording:', error);
            this.showError('Unable to access microphone. Please check permissions.');
        }
    }

    stopRecording() {
        if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
            this.mediaRecorder.stop();
            
            // Stop all tracks to release microphone
            this.mediaRecorder.stream.getTracks().forEach(track => track.stop());
            
            // Update UI
            const recordBtn = document.getElementById('recordBtn');
            const recordText = document.getElementById('recordText');
            const recordingInfo = document.getElementById('recordingInfo');
            
            recordBtn.classList.remove('recording');
            recordText.textContent = 'Start Recording';
            recordingInfo.style.display = 'none';

            // Clear timer
            if (this.recordingInterval) {
                clearInterval(this.recordingInterval);
                this.recordingInterval = null;
            }
        }
    }

    async processAudioFile(file) {
        // Validate file
        if (!this.validateAudioFile(file)) {
            return;
        }

        // Show processing UI
        this.showProcessingSection();
        
        try {
            // Prepare form data
            const formData = new FormData();
            formData.append('audio', file);
            formData.append('language', document.getElementById('languageSelect').value);

            // Update processing steps
            this.updateProcessingStep('step1', 'active');

            // Upload and process
            const response = await fetch('http://localhost:3000/api/transcription/upload', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Upload failed');
            }

            this.updateProcessingStep('step1', 'completed');
            this.updateProcessingStep('step2', 'active');

            const result = await response.json();
            console.log('API Response:', result);

            if (!result.success) {
                throw new Error(result.message || 'Processing failed');
            }

            if (!result.data) {
                throw new Error('No data received from server');
            }

            // Complete all steps
            this.updateProcessingStep('step2', 'completed');
            this.updateProcessingStep('step3', 'completed');
            this.updateProcessingStep('step4', 'completed');

            console.log('About to show results with data:', result.data);

            // Show results
            setTimeout(() => {
                this.showResults(result.data);
            }, 500);

        } catch (error) {
            console.error('Processing error:', error);
            this.showError(error.message || 'Failed to process audio file');
        }
    }

    validateAudioFile(file) {
        // Check file size (25MB limit)
        const maxSize = 25 * 1024 * 1024;
        if (file.size > maxSize) {
            this.showError('File size too large. Please select a file smaller than 25MB.');
            return false;
        }

        // Check file type
        const validTypes = [
            'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/m4a', 
            'audio/ogg', 'audio/flac', 'audio/aac', 'audio/webm',
            'video/mp4', 'video/quicktime', 'video/x-msvideo'
        ];

        const validExtensions = [
            '.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac', 
            '.webm', '.mp4', '.mov', '.avi'
        ];

        const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
        
        if (!validTypes.includes(file.type) && !validExtensions.includes(fileExtension)) {
            this.showError('Invalid file type. Please upload an audio or video file.');
            return false;
        }

        return true;
    }

    showProcessingSection() {
        // Hide all sections
        document.getElementById('uploadSection').style.display = 'none';
        document.getElementById('resultsSection').style.display = 'none';
        document.getElementById('errorSection').style.display = 'none';
        
        // Show processing
        document.getElementById('processingSection').style.display = 'block';
        
        // Reset processing steps
        const steps = ['step1', 'step2', 'step3', 'step4'];
        steps.forEach(stepId => {
            const step = document.getElementById(stepId);
            step.classList.remove('active', 'completed');
        });
    }

    updateProcessingStep(stepId, status) {
        const step = document.getElementById(stepId);
        step.classList.remove('active', 'completed');
        
        if (status) {
            step.classList.add(status);
        }
    }

    showResults(data) {
        console.log('showResults called with data:', data);
        this.currentResults = data;
        
        // Hide other sections
        document.getElementById('uploadSection').style.display = 'none';
        document.getElementById('processingSection').style.display = 'none';
        document.getElementById('errorSection').style.display = 'none';
        
        // Show results
        const resultsSection = document.getElementById('resultsSection');
        if (resultsSection) {
            resultsSection.style.display = 'block';
            resultsSection.classList.add('fade-in');
            console.log('Results section shown');
        } else {
            console.error('Results section not found!');
        }

        // Populate results
        this.populateResults(data);
    }

    populateResults(data) {
        console.log('populateResults called with data:', data);
        
        // Summary
        const summaryText = document.getElementById('summaryText');
        if (summaryText) {
            summaryText.textContent = data.summary || 'No summary available';
            console.log('Summary populated:', data.summary);
        } else {
            console.error('Summary text element not found!');
        }

        // Key Points
        const keyPointsList = document.getElementById('keyPointsList');
        if (keyPointsList) {
            keyPointsList.innerHTML = '';
            
            if (data.keyPoints && data.keyPoints.length > 0) {
                data.keyPoints.forEach(point => {
                    const li = document.createElement('li');
                    li.textContent = point;
                    keyPointsList.appendChild(li);
                });
                console.log('Key points populated:', data.keyPoints.length);
            } else {
                const li = document.createElement('li');
                li.textContent = 'No key points identified';
                keyPointsList.appendChild(li);
                console.log('No key points found');
            }
        } else {
            console.error('Key points list element not found!');
        }

        // Action Items
        const actionItemsList = document.getElementById('actionItemsList');
        actionItemsList.innerHTML = '';
        
        if (data.actionItems && data.actionItems.length > 0) {
            data.actionItems.forEach(item => {
                const actionDiv = this.createActionItemElement(item);
                actionItemsList.appendChild(actionDiv);
            });
        } else {
            const noActions = document.createElement('p');
            noActions.textContent = 'No action items identified';
            noActions.style.color = 'var(--gray-500)';
            actionItemsList.appendChild(noActions);
        }

        // Participants
        const participantsCard = document.getElementById('participantsCard');
        const participantsList = document.getElementById('participantsList');
        
        if (data.participants && data.participants.length > 0) {
            participantsCard.style.display = 'block';
            participantsList.innerHTML = '';
            
            data.participants.forEach(participant => {
                const tag = document.createElement('span');
                tag.className = 'participant-tag';
                tag.textContent = participant;
                participantsList.appendChild(tag);
            });
        } else {
            participantsCard.style.display = 'none';
        }

        // Transcription - handle both original and English versions
        const englishTranscriptionText = document.getElementById('englishTranscriptionText');
        const originalTranscriptionText = document.getElementById('originalTranscriptionText');
        const transcriptionTabs = document.getElementById('transcriptionTabs');
        const originalLanguageLabel = document.getElementById('originalLanguageLabel');

        if (englishTranscriptionText && originalTranscriptionText) {
            // Set English transcription (used for analysis)
            englishTranscriptionText.textContent = data.englishTranscription || data.transcription || 'No English transcription available';
            
            // Set original transcription
            originalTranscriptionText.textContent = data.originalTranscription || data.transcription || 'No original transcription available';
            
            // Update language label
            if (originalLanguageLabel) {
                const languageNames = {
                    'gujarati': '(ગુજરાતી)',
                    'hindi': '(हिन्दी)',
                    'english': '(English)'
                };
                originalLanguageLabel.textContent = languageNames[data.sourceLanguage] || `(${data.sourceLanguage})`;
            }

            // Show tabs only if we have different original and English versions
            if (transcriptionTabs && data.originalTranscription !== data.englishTranscription && data.sourceLanguage !== 'english') {
                transcriptionTabs.style.display = 'flex';
                console.log('Translation tabs shown - original and English transcriptions differ');
            } else {
                transcriptionTabs.style.display = 'none';
                console.log('Translation tabs hidden - same content or already English');
            }

            console.log('Transcription populated:');
            console.log(`- Original (${data.sourceLanguage}): ${(data.originalTranscription || '').length} chars`);
            console.log(`- English: ${(data.englishTranscription || '').length} chars`);
        } else {
            console.error('Transcription text elements not found!');
        }
    }

    createActionItemElement(item) {
        const actionDiv = document.createElement('div');
        actionDiv.className = 'action-item';

        const headerDiv = document.createElement('div');
        headerDiv.className = 'action-item-header';

        const taskSpan = document.createElement('span');
        taskSpan.className = 'action-task';
        taskSpan.textContent = typeof item === 'string' ? item : item.task;

        const prioritySpan = document.createElement('span');
        prioritySpan.className = `action-priority priority-${item.priority || 'medium'}`;
        prioritySpan.textContent = item.priority || 'medium';

        headerDiv.appendChild(taskSpan);
        headerDiv.appendChild(prioritySpan);

        actionDiv.appendChild(headerDiv);

        if (item.owner && item.owner !== 'null') {
            const ownerDiv = document.createElement('div');
            ownerDiv.className = 'action-owner';
            ownerDiv.textContent = `Assigned to: ${item.owner}`;
            actionDiv.appendChild(ownerDiv);
        }

        return actionDiv;
    }

    showError(message) {
        console.log('showError called with message:', message);
        
        // Hide other sections
        document.getElementById('uploadSection').style.display = 'none';
        document.getElementById('processingSection').style.display = 'none';
        document.getElementById('resultsSection').style.display = 'none';
        
        // Show error
        const errorSection = document.getElementById('errorSection');
        const errorMessage = document.getElementById('errorMessage');
        
        if (errorSection && errorMessage) {
            errorSection.style.display = 'block';
            errorMessage.textContent = message;
            console.log('Error displayed:', message);
        } else {
            console.error('Error section elements not found!');
            // Fallback to alert if elements are missing
            alert('Error: ' + message);
        }
    }

    startNewAnalysis() {
        // Reset file input
        document.getElementById('audioFile').value = '';
        
        // Show upload section
        document.getElementById('uploadSection').style.display = 'block';
        document.getElementById('processingSection').style.display = 'none';
        document.getElementById('resultsSection').style.display = 'none';
        document.getElementById('errorSection').style.display = 'none';
        
        // Reset current results
        this.currentResults = null;
    }

    // Export and utility functions
    exportResults(format) {
        if (!this.currentResults) {
            alert('No results to export');
            return;
        }

        if (format === 'txt') {
            this.exportAsText();
        } else if (format === 'pdf') {
            alert('PDF export feature coming soon!');
        }
    }

    exportAsText() {
        const data = this.currentResults;
        let content = `TalkScribe Analysis Report\n`;
        content += `Generated: ${new Date().toLocaleString()}\n`;
        content += `Source Language: ${data.sourceLanguage || data.language || 'gujarati'}\n`;
        
        // Add translation info if applicable
        if (data.sourceLanguage && data.sourceLanguage !== 'english' && data.englishTranscription) {
            content += `Translation: Auto-translated to English for analysis\n`;
        }
        content += `\n`;
        
        content += `SUMMARY:\n${data.summary || 'No summary available'}\n\n`;
        
        content += `KEY DISCUSSION POINTS:\n`;
        if (data.keyPoints && data.keyPoints.length > 0) {
            data.keyPoints.forEach((point, index) => {
                content += `${index + 1}. ${point}\n`;
            });
        } else {
            content += 'No key points identified\n';
        }
        
        content += `\nACTION ITEMS:\n`;
        if (data.actionItems && data.actionItems.length > 0) {
            data.actionItems.forEach((item, index) => {
                const task = typeof item === 'string' ? item : item.task;
                const owner = item.owner && item.owner !== 'null' ? ` (${item.owner})` : '';
                const priority = item.priority ? ` [${item.priority.toUpperCase()}]` : '';
                content += `${index + 1}. ${task}${owner}${priority}\n`;
            });
        } else {
            content += 'No action items identified\n';
        }
        
        if (data.participants && data.participants.length > 0) {
            content += `\nPARTICIPANTS:\n`;
            data.participants.forEach(participant => {
                content += `- ${participant}\n`;
            });
        }
        
        // Include both transcriptions if available
        if (data.englishTranscription && data.originalTranscription && data.englishTranscription !== data.originalTranscription) {
            content += `\nENGLISH TRANSCRIPTION (Used for Analysis):\n${data.englishTranscription || 'No English transcription available'}\n\n`;
            content += `ORIGINAL TRANSCRIPTION (${data.sourceLanguage || 'Source'}):\n${data.originalTranscription || 'No original transcription available'}`;
        } else {
            content += `\nFULL TRANSCRIPTION:\n${data.transcription || data.englishTranscription || 'No transcription available'}`;
        }
        
        this.downloadTextFile(content, `talkscribe-analysis-${Date.now()}.txt`);
    }

    downloadTextFile(content, filename) {
        const blob = new Blob([content], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    }

    copyToClipboard() {
        if (!this.currentResults) {
            alert('No results to copy');
            return;
        }

        const summary = this.currentResults.summary || 'No summary available';
        const keyPoints = this.currentResults.keyPoints || [];
        const actionItems = this.currentResults.actionItems || [];

        let content = `Summary: ${summary}\n\n`;
        
        if (keyPoints.length > 0) {
            content += `Key Points:\n`;
            keyPoints.forEach((point, index) => {
                content += `${index + 1}. ${point}\n`;
            });
            content += '\n';
        }
        
        if (actionItems.length > 0) {
            content += `Action Items:\n`;
            actionItems.forEach((item, index) => {
                const task = typeof item === 'string' ? item : item.task;
                const owner = item.owner && item.owner !== 'null' ? ` (${item.owner})` : '';
                content += `${index + 1}. ${task}${owner}\n`;
            });
        }

        navigator.clipboard.writeText(content).then(() => {
            // Show temporary success message
            const button = event.target.closest('.btn');
            const originalText = button.innerHTML;
            button.innerHTML = '<i class="fas fa-check"></i> Copied!';
            button.style.background = 'var(--success-color)';
            
            setTimeout(() => {
                button.innerHTML = originalText;
                button.style.background = '';
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy:', err);
            alert('Failed to copy to clipboard');
        });
    }
}

// Toggle transcription visibility
function toggleTranscription() {
    const content = document.getElementById('transcriptionContent');
    const toggle = document.getElementById('transcriptionToggle');
    
    if (content.style.display === 'none') {
        content.style.display = 'block';
        toggle.classList.add('rotated');
    } else {
        content.style.display = 'none';
        toggle.classList.remove('rotated');
    }
}

// Switch between original and English transcription tabs
function switchTranscriptionTab(tabType) {
    const englishText = document.getElementById('englishTranscriptionText');
    const originalText = document.getElementById('originalTranscriptionText');
    const tabButtons = document.querySelectorAll('.tab-button');
    
    // Remove active class from all tab buttons
    tabButtons.forEach(button => button.classList.remove('active'));
    
    if (tabType === 'english') {
        // Show English transcription
        if (englishText) englishText.style.display = 'block';
        if (originalText) originalText.style.display = 'none';
        
        // Add active class to English tab
        const englishTab = document.querySelector('.tab-button[onclick*="english"]');
        if (englishTab) englishTab.classList.add('active');
        
        console.log('Switched to English transcription tab');
    } else if (tabType === 'original') {
        // Show original transcription
        if (englishText) englishText.style.display = 'none';
        if (originalText) originalText.style.display = 'block';
        
        // Add active class to original tab
        const originalTab = document.querySelector('.tab-button[onclick*="original"]');
        if (originalTab) originalTab.classList.add('active');
        
        console.log('Switched to original transcription tab');
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new TalkScribe();
});
