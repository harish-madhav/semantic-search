import './styles.css';

class SemanticSearchApp {
    constructor() {
        this.apiBase = '/api';
        this.currentQuery = '';
        this.isSearching = false;
        
        this.initializeElements();
        this.bindEvents();
        this.loadInitialData();
    }

    initializeElements() {
        // Search elements
        this.searchInput = document.getElementById('searchInput');
        this.searchBtn = document.getElementById('searchBtn');
        this.contentTypeFilter = document.getElementById('contentTypeFilter');
        this.localeFilter = document.getElementById('localeFilter');
        this.limitFilter = document.getElementById('limitFilter');
        
        // State elements
        this.loadingState = document.getElementById('loadingState');
        this.searchResults = document.getElementById('searchResults');
        this.emptyState = document.getElementById('emptyState');
        this.errorState = document.getElementById('errorState');
        
        // Results elements
        this.resultsTitle = document.getElementById('resultsTitle');
        this.resultsCount = document.getElementById('resultsCount');
        this.searchTime = document.getElementById('searchTime');
        this.resultsList = document.getElementById('resultsList');
        
        // Other elements
        this.refreshIndexBtn = document.getElementById('refreshIndex');
        this.totalEntries = document.getElementById('totalEntries');
        this.retryBtn = document.getElementById('retryBtn');
        this.errorMessage = document.getElementById('errorMessage');
    }

    bindEvents() {
        // Search events
        this.searchBtn.addEventListener('click', () => this.performSearch());
        this.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.performSearch();
            }
        });
        
        // Filter events
        this.contentTypeFilter.addEventListener('change', () => this.performSearch());
        this.localeFilter.addEventListener('change', () => this.performSearch());
        this.limitFilter.addEventListener('change', () => this.performSearch());
        
        // Other events
        this.refreshIndexBtn.addEventListener('click', () => this.refreshIndex());
        this.retryBtn.addEventListener('click', () => this.performSearch());
        
        // Example query clicks
        document.querySelectorAll('.example-tag').forEach(tag => {
            tag.addEventListener('click', (e) => {
                const query = e.target.getAttribute('data-query');
                this.searchInput.value = query;
                this.performSearch();
            });
        });
    }

    async loadInitialData() {
        try {
            await Promise.all([
                this.loadContentTypes(),
                this.loadLocales(),
                this.loadIndexStats()
            ]);
        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    }

    async loadContentTypes() {
        try {
            const response = await fetch(`${this.apiBase}/content-types`);
            if (!response.ok) throw new Error('Failed to load content types');
            
            const contentTypes = await response.json();
            
            this.contentTypeFilter.innerHTML = '<option value="">All Types</option>';
            contentTypes.forEach(ct => {
                const option = document.createElement('option');
                option.value = ct.uid;
                option.textContent = ct.title;
                this.contentTypeFilter.appendChild(option);
            });
        } catch (error) {
            console.error('Error loading content types:', error);
        }
    }

    async loadLocales() {
        try {
            const response = await fetch(`${this.apiBase}/locales`);
            if (!response.ok) throw new Error('Failed to load locales');
            
            const locales = await response.json();
            
            this.localeFilter.innerHTML = '<option value="">All Locales</option>';
            locales.forEach(locale => {
                const option = document.createElement('option');
                option.value = locale.code;
                option.textContent = `${locale.name} (${locale.code})`;
                this.localeFilter.appendChild(option);
            });
        } catch (error) {
            console.error('Error loading locales:', error);
        }
    }

    async loadIndexStats() {
        try {
            const response = await fetch(`${this.apiBase}/health`);
            if (!response.ok) throw new Error('Failed to load stats');
            
            // For now, we'll show a placeholder. In a real app, you'd have a stats endpoint
            this.totalEntries.textContent = 'Loading...';
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }

    async performSearch() {
        const query = this.searchInput.value.trim();
        
        if (!query) {
            this.showEmptyState();
            return;
        }

        if (this.isSearching) return;

        this.currentQuery = query;
        this.isSearching = true;
        
        this.showLoadingState();
        
        const startTime = Date.now();
        
        try {
            const searchParams = {
                query,
                contentType: this.contentTypeFilter.value || null,
                locale: this.localeFilter.value || null,
                limit: parseInt(this.limitFilter.value)
            };

            const response = await fetch(`${this.apiBase}/search`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(searchParams)
            });

            if (!response.ok) {
                throw new Error(`Search failed: ${response.status}`);
            }

            const data = await response.json();
            const searchTime = Date.now() - startTime;
            
            this.displayResults(data, searchTime);
            
        } catch (error) {
            console.error('Search error:', error);
            this.showErrorState(error.message);
        } finally {
            this.isSearching = false;
        }
    }

    displayResults(data, searchTime) {
        const { query, results, total } = data;
        
        this.resultsTitle.textContent = `Results for "${query}"`;
        this.resultsCount.textContent = `${total} result${total !== 1 ? 's' : ''}`;
        this.searchTime.textContent = `in ${searchTime}ms`;
        
        if (results.length === 0) {
            this.showEmptyState();
            return;
        }

        this.resultsList.innerHTML = '';
        
        results.forEach((result, index) => {
            const resultElement = this.createResultElement(result, index + 1);
            this.resultsList.appendChild(resultElement);
        });

        this.showSearchResults();
    }

    createResultElement(result, index) {
        const div = document.createElement('div');
        div.className = 'result-item';
        
        const similarityPercentage = Math.round(result.similarityScore * 100);
        const similarityColor = this.getSimilarityColor(result.similarityScore);
        
        div.innerHTML = `
            <div class="result-header">
                <div>
                    <div class="result-title">${this.escapeHtml(result.title)}</div>
                </div>
                <div class="result-similarity" style="background: ${similarityColor}">
                    ${similarityPercentage}% match
                </div>
            </div>
            
            <div class="result-meta">
                <span>
                    <i class="fas fa-tag"></i>
                    ${this.escapeHtml(result.contentType)}
                </span>
                <span>
                    <i class="fas fa-globe"></i>
                    ${this.escapeHtml(result.locale)}
                </span>
                <span>
                    <i class="fas fa-calendar"></i>
                    ${new Date(result.updatedAt).toLocaleDateString()}
                </span>
            </div>
            
            <div class="result-content">
                ${this.escapeHtml(result.searchableText || 'No preview available')}
            </div>
            
            <div class="result-actions">
                ${result.url ? `<a href="${result.url}" target="_blank" class="result-action">
                    <i class="fas fa-external-link-alt"></i>
                    View Content
                </a>` : ''}
                <button class="result-action" data-action="copy-uid" data-uid="${this.escapeHtml(result.uid)}">
                    <i class="fas fa-copy"></i>
                    Copy UID
                </button>
            </div>
        `;

        const copyBtn = div.querySelector('[data-action="copy-uid"]');
        if (copyBtn) {
            copyBtn.addEventListener('click', async (e) => {
                e.preventDefault();
                const uid = copyBtn.getAttribute('data-uid');
                await this.copyToClipboard(uid, copyBtn);
            });
        }
        
        return div;
    }

    getSimilarityColor(similarity) {
        if (similarity >= 0.8) return 'linear-gradient(135deg, #10b981, #059669)';
        if (similarity >= 0.6) return 'linear-gradient(135deg, #f59e0b, #d97706)';
        if (similarity >= 0.4) return 'linear-gradient(135deg, #ef4444, #dc2626)';
        return 'linear-gradient(135deg, #6b7280, #4b5563)';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    async copyToClipboard(uid, buttonEl) {
        const showOk = () => {
            if (!buttonEl) return;
            const original = buttonEl.innerHTML;
            buttonEl.innerHTML = '<i class="fas fa-check"></i> Copied!';
            setTimeout(() => { buttonEl.innerHTML = original; }, 1200);
        };

        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(uid);
                showOk();
                return;
            }
        } catch (_) {}

        // Fallback for older browsers
        try {
            const textarea = document.createElement('textarea');
            textarea.value = uid;
            textarea.setAttribute('readonly', '');
            textarea.style.position = 'absolute';
            textarea.style.left = '-9999px';
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            showOk();
        } catch (error) {
            console.error('Failed to copy UID:', error);
            if (buttonEl) {
                buttonEl.innerHTML = '<i class="fas fa-times"></i> Copy failed';
                setTimeout(() => { buttonEl.innerHTML = '<i class="fas fa-copy"></i> Copy UID'; }, 1500);
            }
        }
    }

    async refreshIndex() {
        if (this.isSearching) return;
        
        this.refreshIndexBtn.disabled = true;
        this.refreshIndexBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Refreshing...';
        
        try {
            const response = await fetch(`${this.apiBase}/initialize-index`, {
                method: 'POST'
            });
            
            if (!response.ok) {
                throw new Error('Failed to refresh index');
            }
            
            const data = await response.json();
            console.log('Index refreshed:', data);
            
            // Reload stats
            await this.loadIndexStats();
            
        } catch (error) {
            console.error('Error refreshing index:', error);
            alert('Failed to refresh index. Please try again.');
        } finally {
            this.refreshIndexBtn.disabled = false;
            this.refreshIndexBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh Index';
        }
    }

    showLoadingState() {
        this.hideAllStates();
        this.loadingState.classList.remove('hidden');
    }

    showSearchResults() {
        this.hideAllStates();
        this.searchResults.classList.remove('hidden');
    }

    showEmptyState() {
        this.hideAllStates();
        this.emptyState.classList.remove('hidden');
    }

    showErrorState(message) {
        this.hideAllStates();
        this.errorMessage.textContent = message;
        this.errorState.classList.remove('hidden');
    }

    hideAllStates() {
        this.loadingState.classList.add('hidden');
        this.searchResults.classList.add('hidden');
        this.emptyState.classList.add('hidden');
        this.errorState.classList.add('hidden');
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new SemanticSearchApp();
});
