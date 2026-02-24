function crudDelete(apiBase) {
  document.querySelectorAll('.btn-eliminar').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var id = this.getAttribute('data-id');
      var apiPath = this.getAttribute('data-api');
      if (!id || !apiPath || !confirm('¿Eliminar este registro?')) return;
      var token = localStorage.getItem('token');
      var headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = 'Bearer ' + token;
      fetch(apiBase + apiPath + '/' + id, { method: 'DELETE', headers: headers })
        .then(function(r) {
          if (r.ok || r.status === 204) window.location.reload();
          else r.json().then(function(d) { alert(d.error || 'Error al eliminar'); });
        })
        .catch(function() { alert('Error de conexión'); });
    });
  });
}
