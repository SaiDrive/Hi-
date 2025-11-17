// Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// Global state
let currentContentId = null;
let currentTopic = null;
let currentPlatform = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    loadPendingContent();
    loadScheduledPosts();
});

function setupEventListeners() {
    document.getElementById('generate-form').addEventListener('submit', handleGenerate);
    document.getElementById('schedule-form').addEventListener('submit', handleSchedule);
}

// Generate content
async function handleGenerate(e) {
    e.preventDefault();
    
    const topic = document.getElementById('topic').value;
    const platform = document.getElementById('platform').value;
    
    currentTopic = topic;
    currentPlatform = platform;
    
    showStatus('generate-status', 'Generating content with AI...', 'loading');
    
    try {
        const response = await fetch(`${API_BASE_URL}/content/generate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ topic, platform })
        });
        
        if (!response.ok) {
            throw new Error('Failed to generate content');
        }
        
        const data = await response.json();
        
        currentContentId = data.contentId;
        displayPreview(data);
        
        showStatus('generate-status', 'Content generated successfully!', 'success');
        
        setTimeout(() => {
            document.getElementById('generate-status').style.display = 'none';
        }, 3000);
        
    } catch (error) {
        showStatus('generate-status', `Error: ${error.message}`, 'error');
    }
}

// Display preview
function displayPreview(data) {
    document.getElementById('preview-text-content').textContent = data.text;
    document.getElementById('preview-image-content').src = data.imageUrl;
    document.getElementById('preview-section').style.display = 'block';
    document.getElementById('schedule-section').style.display = 'none';
}

// Approve content
async function approveContent() {
    if (!currentContentId) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/content/${currentContentId}/approve`, {
            method: 'PATCH'
        });
        
        if (!response.ok) {
            throw new Error('Failed to approve content');
        }
        
        alert('Content approved! Now you can schedule it.');
        document.getElementById('schedule-section').style.display = 'block';
        loadPendingContent();
        
    } catch (error) {
        alert(`Error: ${error.message}`);
    }
}

// Reject content
async function rejectContent() {
    if (!currentContentId) return;
    
    if (confirm('Are you sure you want to reject this content?')) {
        try {
            const response = await fetch(`${API_BASE_URL}/content/${currentContentId}/reject`, {
                method: 'PATCH'
            });
            
            if (!response.ok) {
                throw new Error('Failed to reject content');
            }
            
            alert('Content rejected');
            document.getElementById('preview-section').style.display = 'none';
            currentContentId = null;
            loadPendingContent();
            
        } catch (error) {
            alert(`Error: ${error.message}`);
        }
    }
}

// Regenerate content
function regenerate() {
    if (currentTopic && currentPlatform) {
        document.getElementById('topic').value = currentTopic;
        document.getElementById('platform').value = currentPlatform;
        document.getElementById('generate-form').dispatchEvent(new Event('submit'));
    }
}

// Schedule post
async function handleSchedule(e) {
    e.preventDefault();
    
    if (!currentContentId) {
        alert('No content to schedule');
        return;
    }
    
    const scheduledTime = document.getElementById('scheduled-time').value;
    
    showStatus('schedule-status', 'Scheduling post...', 'loading');
    
    try {
        const response = await fetch(`${API_BASE_URL}/schedule`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contentId: currentContentId,
                scheduledTime,
                platform: currentPlatform
            })
        });
        
        if (!response.ok) {
            throw new Error('Failed to schedule post');
        }
        
        showStatus('schedule-status', 'Post scheduled successfully!', 'success');
        
        // Reset form
        document.getElementById('schedule-form').reset();
        document.getElementById('preview-section').style.display = 'none';
        document.getElementById('schedule-section').style.display = 'none';
        
        currentContentId = null;
        
        loadScheduledPosts();
        
        setTimeout(() => {
            document.getElementById('schedule-status').style.display = 'none';
        }, 3000);
        
    } catch (error) {
        showStatus('schedule-status', `Error: ${error.message}`, 'error');
    }
}

// Load pending content
async function loadPendingContent() {
    try {
        const response = await fetch(`${API_BASE_URL}/content?status=pending_review`);
        const data = await response.json();
        
        const listEl = document.getElementById('pending-list');
        
        if (data.content.length === 0) {
            listEl.innerHTML = '<p>No pending content</p>';
            return;
        }
        
        listEl.innerHTML = data.content.map(item => `
            <div class="content-item">
                <h4>${item.topic}</h4>
                <p><strong>Platform:</strong> ${item.platform}</p>
                <p><strong>Created:</strong> ${new Date(item.createdAt._seconds * 1000).toLocaleString()}</p>
                <span class="badge badge-pending">${item.status}</span>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading pending content:', error);
    }
}

// Load scheduled posts
async function loadScheduledPosts() {
    try {
        const response = await fetch(`${API_BASE_URL}/schedule?posted=false`);
        const data = await response.json();
        
        const listEl = document.getElementById('scheduled-list');
        
        if (data.scheduledPosts.length === 0) {
            listEl.innerHTML = '<p>No scheduled posts</p>';
            return;
        }
        
        listEl.innerHTML = data.scheduledPosts.map(item => `
            <div class="content-item">
                <p><strong>Platform:</strong> ${item.platform}</p>
                <p><strong>Text:</strong> ${item.text ? item.text.substring(0, 100) + '...' : 'N/A'}</p>
                <p><strong>Scheduled for:</strong> ${new Date(item.scheduledTime._seconds * 1000).toLocaleString()}</p>
                <span class="badge badge-scheduled">${item.status}</span>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading scheduled posts:', error);
    }
}

// Utility function to show status messages
function showStatus(elementId, message, type) {
    const el = document.getElementById(elementId);
    el.textContent = message;
    el.className = `status-message ${type}`;
    el.style.display = 'block';
}
