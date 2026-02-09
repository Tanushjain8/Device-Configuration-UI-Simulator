/**
 * ABB Device Configurator Simulator
 * Logic for dynamic form rendering, state management, and interaction.
 */

class DeviceConfigurator {
    constructor() {
        this.devices = {};
        this.currentDeviceId = null;
        this.originalData = null; // To track changes for Reset

        // DOM Elements
        this.deviceList = document.getElementById('deviceList');
        this.configArea = document.getElementById('configArea');
        this.deviceNameHeader = document.getElementById('selectedDeviceName');
        this.deviceStatusBadge = document.getElementById('selectedDeviceStatus');
        this.loadingOverlay = document.getElementById('loadingOverlay');
        this.toast = document.getElementById('toast');

        // Buttons
        this.btnSave = document.getElementById('btnSave');
        this.btnReset = document.getElementById('btnReset');
        this.btnExport = document.getElementById('btnExport');

        this.init();
    }

    async init() {
        try {
            // Simulate initial network delay for premium feel
            await new Promise(resolve => setTimeout(resolve, 800));
            
            const response = await fetch('devices.json');
            this.devices = await response.json();
            
            this.renderSidebar();
            this.setupEventListeners();
        } catch (error) {
            console.error('Failed to load device data:', error);
            this.showToast('Error: Failed to load system configuration', 'red');
        }
    }

    setupEventListeners() {
        this.btnSave.addEventListener('click', () => this.handleSave());
        this.btnReset.addEventListener('click', () => this.handleReset());
        this.btnExport.addEventListener('click', () => this.handleExport());
        
        // Form change tracking
        this.configArea.addEventListener('input', () => {
            this.btnSave.disabled = false;
            this.btnReset.disabled = false;
        });
    }

    renderSidebar() {
        this.deviceList.innerHTML = '<div class="nav-label">DEVICES</div>';
        
        Object.entries(this.devices).forEach(([id, device]) => {
            const item = document.createElement('div');
            item.className = 'device-item';
            item.dataset.id = id;
            
            const icon = this.getDeviceIcon(device.type);
            
            item.innerHTML = `
                <div class="device-icon">${icon}</div>
                <div class="device-info">
                    <span class="device-name">${device.name}</span>
                    <span class="device-type">${device.type}</span>
                </div>
            `;
            
            item.addEventListener('click', () => this.selectDevice(id));
            this.deviceList.appendChild(item);
        });
    }

    getDeviceIcon(type) {
        switch(type) {
            case 'Temperature': return '🌡️';
            case 'Flow': return '💧';
            case 'Pressure': return '🔘';
            default: return '⚙️';
        }
    }

    async selectDevice(id) {
        if (this.currentDeviceId === id) return;

        // Visual update
        document.querySelectorAll('.device-item').forEach(el => el.classList.remove('active'));
        document.querySelector(`[data-id="${id}"]`).classList.add('active');

        // Show loading
        this.loadingOverlay.classList.remove('hidden');
        
        // Simulate loading time
        await new Promise(resolve => setTimeout(resolve, 600));

        this.currentDeviceId = id;
        this.originalData = JSON.parse(JSON.stringify(this.devices[id])); // Deep copy
        
        this.renderForm(id);
        this.updateHeader(id);
        
        this.btnExport.disabled = false;
        this.btnSave.disabled = true;
        this.btnReset.disabled = true;

        this.loadingOverlay.classList.add('hidden');
    }

    updateHeader(id) {
        const device = this.devices[id];
        this.deviceNameHeader.textContent = device.name;
        this.deviceStatusBadge.textContent = device.status;
        this.deviceStatusBadge.className = `device-status-badge status-${device.status}`;
    }

    renderForm(id) {
        const device = this.devices[id];
        this.configArea.innerHTML = '';

        device.groups.forEach(group => {
            const groupEl = document.createElement('div');
            groupEl.className = 'param-group';
            
            let fieldsHTML = '';
            group.fields.forEach(field => {
                fieldsHTML += `
                    <div class="form-field">
                        <label for="${field.id}">${field.label}</label>
                        ${this.renderInput(field)}
                    </div>
                `;
            });

            groupEl.innerHTML = `
                <h2>${group.title}</h2>
                <div class="form-grid">
                    ${fieldsHTML}
                </div>
            `;
            this.configArea.appendChild(groupEl);
        });
    }

    renderInput(field) {
        if (field.type === 'select') {
            return `
                <select id="${field.id}">
                    ${field.options.map(opt => `<option value="${opt}" ${opt === field.value ? 'selected' : ''}>${opt}</option>`).join('')}
                </select>
            `;
        }
        return `
            <input type="${field.type}" id="${field.id}" value="${field.value}" placeholder="Enter ${field.label.toLowerCase()}">
        `;
    }

    handleSave() {
        this.showToast('Saving configuration...', 'abb-red');
        
        // Update local state from DOM
        const device = this.devices[this.currentDeviceId];
        device.groups.forEach(group => {
            group.fields.forEach(field => {
                const input = document.getElementById(field.id);
                if (input) {
                    field.value = field.type === 'number' ? parseFloat(input.value) : input.value;
                }
            });
        });

        setTimeout(() => {
            this.showToast('✅ Configuration saved successfully');
            this.btnSave.disabled = true;
            this.originalData = JSON.parse(JSON.stringify(device)); // Update original data
        }, 1000);
    }

    handleReset() {
        if (!confirm('Are you sure you want to discard changes?')) return;
        
        this.devices[this.currentDeviceId] = JSON.parse(JSON.stringify(this.originalData));
        this.renderForm(this.currentDeviceId);
        this.btnSave.disabled = true;
        this.btnReset.disabled = true;
        this.showToast('↺ Settings reset to last saved state');
    }

    handleExport() {
        const dataStr = JSON.stringify(this.devices[this.currentDeviceId], null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `${this.currentDeviceId}_config.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
        
        this.showToast('📦 Configuration exported as JSON');
    }

    showToast(message, borderColor = 'var(--success)') {
        this.toast.textContent = message;
        this.toast.style.borderLeftColor = borderColor;
        this.toast.classList.remove('hidden');
        
        setTimeout(() => {
            this.toast.classList.add('hidden');
        }, 3000);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.configApp = new DeviceConfigurator();
});
