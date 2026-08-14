/**
 * demo.js — Comportements du banc d'essai (aucun rapport avec l'extension,
 * ce script simule des sites réels : wizard, AJAX, SPA, modale…).
 */
(function () {
  'use strict';

  /* --- 1, 2 : soumission simple avec message de confirmation --- */
  document.querySelectorAll('form[data-case="contact"], form[data-case="signup"], form[data-case="captcha"], form[data-case="security"], form[data-case="dynamic"], form[data-case="admin"]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = document.createElement('div');
      ok.className = 'ok';
      ok.setAttribute('role', 'status');
      ok.textContent = 'Merci ! Votre demande a bien été enregistrée.';
      form.replaceWith(ok);
    });
  });

  /* --- 3 : wizard multi-étapes --- */
  const wizard = document.getElementById('wizard');
  if (wizard) {
    const steps = Array.from(wizard.querySelectorAll('.w-step'));
    const labels = Array.from(document.querySelectorAll('#w-steps span'));
    let current = 0;

    const show = (i) => {
      steps.forEach((s, k) => (s.hidden = k !== i));
      labels.forEach((l, k) => l.classList.toggle('on', k === i));
      current = i;
    };

    wizard.addEventListener('click', (e) => {
      const next = e.target.closest('[data-next]');
      const prev = e.target.closest('[data-prev]');
      if (next) {
        // Validation HTML5 de l'étape courante avant de progresser.
        const invalid = steps[current].querySelectorAll(':invalid');
        if (invalid.length) { invalid[0].reportValidity(); return; }
        // Petit délai : simule un rendu asynchrone.
        setTimeout(() => show(Math.min(current + 1, steps.length - 1)), 250);
      } else if (prev) {
        show(Math.max(current - 1, 0));
      }
    });

    wizard.addEventListener('submit', (e) => {
      e.preventDefault();
      wizard.hidden = true;
      document.getElementById('wizard-ok').hidden = false;
    });
  }

  /* --- 4 : validation AJAX différée --- */
  const ajax = document.querySelector('form[data-case="ajax"]');
  if (ajax) {
    ajax.addEventListener('submit', (e) => {
      e.preventDefault();
      const btn = ajax.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Envoi en cours…';
      setTimeout(() => {
        ajax.querySelector('.ok').hidden = false;
        btn.hidden = true;
      }, 1200);
    });
  }

  /* --- 5 : champs conditionnels --- */
  const typeSelect = document.getElementById('c5-type');
  if (typeSelect) {
    typeSelect.addEventListener('change', () => {
      // Les champs apparaissent 400 ms après : teste la re-détection dynamique.
      setTimeout(() => {
        document.getElementById('c5-extra').hidden = typeSelect.value !== 'pro';
      }, 400);
    });
  }

  /* --- 8 : modale --- */
  const modal = document.getElementById('modal');
  if (modal) {
    document.getElementById('open-modal').addEventListener('click', () => modal.showModal());
    document.getElementById('close-modal').addEventListener('click', () => modal.close());
    modal.querySelector('form').addEventListener('submit', () => {
      setTimeout(() => {
        modal.close();
        const ok = document.createElement('p');
        ok.className = 'ok';
        ok.textContent = 'Merci, votre inscription est confirmée.';
        document.getElementById('c8').appendChild(ok);
      }, 200);
    });
  }

  /* --- 9 : rendu type SPA avec pushState --- */
  const mount = document.getElementById('spa-mount');
  if (mount) {
    mount.addEventListener('click', () => {
      const root = document.getElementById('spa-root');
      root.innerHTML = '<p style="color:#64748b;font-size:13px">Chargement de la vue…</p>';
      history.pushState({}, '', '#/inscription');
      setTimeout(() => {
        root.innerHTML = `
          <form data-case="spa">
            <div class="form-group"><label for="s-fn">Prénom</label><input id="s-fn" name="prenom" required></div>
            <div class="form-group"><label for="s-em">E-mail</label><input id="s-em" name="email" type="email" required></div>
            <div class="form-group"><label for="s-tel">Téléphone</label><input id="s-tel" name="telephone" type="tel" required></div>
            <div class="actions"><button type="submit" class="primary">Continuer</button></div>
          </form>`;
        root.querySelector('form').addEventListener('submit', (e) => {
          e.preventDefault();
          root.innerHTML = '<div class="ok" role="status">Merci ! Étape terminée avec succès.</div>';
        });
      }, 800);
    });
  }
})();
