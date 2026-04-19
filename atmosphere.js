window.Experiments = window.Experiments || {};

window.Experiments['atmosphere'] = {
    canvas: null,
    ctx: null,
    animId: null,

    init: function(containerEl, controlsEl) {
        console.log("Atmosphere DEBUG Init");
        containerEl.innerHTML = '';
        this.canvas = document.createElement('canvas');
        this.canvas.width = containerEl.clientWidth || 800;
        this.canvas.height = containerEl.clientHeight || 600;
        this.canvas.style.background = 'blue'; // Explicit blue background
        containerEl.appendChild(this.canvas);
        this.ctx = this.canvas.getContext('2d');
        
        this.loop();
    },

    loop: function() {
        if (!this.canvas) return;
        this.draw();
        this.animId = requestAnimationFrame(() => this.loop());
    },

    draw: function() {
        const w = this.canvas.width;
        const h = this.canvas.height;
        this.ctx.fillStyle = 'red';
        this.ctx.fillRect(50, 50, 200, 200);
        this.ctx.fillStyle = 'white';
        this.ctx.font = '30px Arial';
        this.ctx.fillText('DEBUG ACTIVE', 60, 100);
    },

    cleanup: function() {
        cancelAnimationFrame(this.animId);
        if (this.canvas) this.canvas.remove();
    }
};
