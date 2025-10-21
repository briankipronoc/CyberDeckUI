const routes = {
    '#dashboard': 'dashboard.html',
    '#system-control': 'system-control.html',
    '#terminal': 'terminal.html'
};

const contentElement = document.getElementById('main-content');

async function loadContent(path) {
    try {
        const response = await fetch(path);
        if (!response.ok) {
            throw new Error(`Failed to load page: ${response.status}`);
        }
        const html = await response.text();
        contentElement.innerHTML = html;

        // Find and execute any scripts within the loaded content
        const scripts = contentElement.querySelectorAll('script');
        scripts.forEach(script => {
            // To ensure scripts are re-executed, we must create a new script element
            const newScript = document.createElement('script');
            
            // Copy all attributes from the original script to the new one
            Array.from(script.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
            
            // Copy the script's content
            newScript.textContent = script.textContent;

            // The most reliable way to execute a script is to append it to the document.
            // For module scripts, the browser handles loading. For inline scripts, it executes the content.
            // We append to the original script's parent to maintain logical DOM structure, then remove the original.
            if (script.parentNode) {
                script.parentNode.appendChild(newScript);
                script.parentNode.removeChild(script);
            }
        });

    } catch (error) {
        console.error('Error loading content:', error);
        contentElement.innerHTML = `<div class="p-8 text-red-500">Error: Could not load content for ${path}.</div>`;
    }
}

function handleRouteChange() {
    const hash = window.location.hash || '#dashboard'; // Default to dashboard
    const path = routes[hash];
    if (path) {
        loadContent(path);
    } else {
        contentElement.innerHTML = `<div class="p-8 text-yellow-400">404 - Page not found.</div>`;
    }
}

// Listen for hash changes
window.addEventListener('hashchange', handleRouteChange);
// Load initial content
handleRouteChange();