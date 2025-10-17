// ==================== Custom Select JavaScript ====================

function initCustomSelects() {
    // Find all select elements that should be customized
    const selects = document.querySelectorAll('select:not(.no-custom)');
    
    selects.forEach(select => {
        // 如果已經被包裝，跳過（避免重複包裝）
        if (select.parentElement && select.parentElement.classList.contains('custom-select-wrapper')) {
            // 已經初始化過，直接跳過
            return;
        }
        
        // Create custom select wrapper
        const wrapper = document.createElement('div');
        wrapper.className = 'custom-select-wrapper';
        
        // Create trigger element
        const trigger = document.createElement('div');
        trigger.className = 'select-trigger';
        
        const selectedText = document.createElement('span');
        const defaultOption = select.querySelector('option[value=""]') || select.querySelector('option:first-child');
        selectedText.textContent = defaultOption ? defaultOption.textContent : 'Select an option';
        trigger.appendChild(selectedText);
        
        // Create options container
        const optionsContainer = document.createElement('div');
        optionsContainer.className = 'options-container';
        
        // Add options
        Array.from(select.options).forEach((option, index) => {
            const optionDiv = document.createElement('div');
            optionDiv.className = 'option';
            optionDiv.textContent = option.textContent;
            optionDiv.setAttribute('data-value', option.value);
            
            // 如果是 placeholder（空值選項），標記為禁用但仍顯示
            if (option.value === '' || option.disabled) {
                optionDiv.classList.add('disabled');
            }
            
            if (option.selected && option.value !== '') {
                optionDiv.classList.add('selected');
                selectedText.textContent = option.textContent;
            }
            
            // Click handler
            optionDiv.addEventListener('click', function() {
                if (this.classList.contains('disabled')) return;
                
                // Remove selected class from all options
                optionsContainer.querySelectorAll('.option').forEach(opt => {
                    opt.classList.remove('selected');
                });
                
                // Add selected class to clicked option
                this.classList.add('selected');
                
                // Update trigger text
                selectedText.textContent = this.textContent;
                
                // Update original select value
                select.value = this.getAttribute('data-value');
                
                // Trigger change event on original select
                const event = new Event('change', { bubbles: true });
                select.dispatchEvent(event);
                
                // Close dropdown
                wrapper.classList.remove('open');
            });
            
            optionsContainer.appendChild(optionDiv);
        });
        
        // Insert custom select before original
        select.parentElement.insertBefore(wrapper, select);
        wrapper.appendChild(trigger);
        wrapper.appendChild(optionsContainer);
        
        // Toggle dropdown
        trigger.addEventListener('click', function(e) {
            e.stopPropagation();
            wrapper.classList.toggle('open');
            
            // Close other open selects
            document.querySelectorAll('.custom-select-wrapper.open').forEach(other => {
                if (other !== wrapper) {
                    other.classList.remove('open');
                }
            });
        });
        
        // Keep select for form submission
        select.style.display = 'none';
    });
    
    // Close dropdown when clicking outside
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.custom-select-wrapper')) {
            document.querySelectorAll('.custom-select-wrapper.open').forEach(wrapper => {
                wrapper.classList.remove('open');
            });
        }
    });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCustomSelects);
} else {
    initCustomSelects();
}

// Re-initialize when new content is added (for dynamic forms)
window.reinitCustomSelects = initCustomSelects;
