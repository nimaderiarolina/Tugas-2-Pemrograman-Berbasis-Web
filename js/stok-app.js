var stokApp = new Vue({
  el: '#stok-app',

  data: {
    upbjjList:    dataBahanAjar.upbjjList,
    kategoriList: dataBahanAjar.kategoriList,
    stok:         dataBahanAjar.stok.map(s => Object.assign({}, s)),

    filterUpbjj:    '',
    filterKategori: '',
    filterReorder:  false,
    filterKosong:   false,
    sortField:      'judul',
    sortAsc:        true,

    showAddModal: false,
    newItem: {
      kode: '', judul: '', kategori: '', upbjj: '',
      lokasiRak: '', harga: '', qty: '', safety: '', catatanHTML: ''
    },
    addErrors: {},

    showEditModal: false,
    editItem: null,
    editErrors: {},

    reorderCount: 0,

    toast: {
      show: false,
      message: '',
      type: 'success',
      _timer: null,
    },
  },

  computed: {
    filteredKategoriList() {
      if (!this.filterUpbjj) return [];
      const available = this.stok
        .filter(s => s.upbjj === this.filterUpbjj)
        .map(s => s.kategori);
      return [...new Set(available)];
    },

    filteredStok() {
      let list = this.stok.slice();

      if (this.filterUpbjj)    list = list.filter(s => s.upbjj === this.filterUpbjj);
      if (this.filterKategori) list = list.filter(s => s.kategori === this.filterKategori);
      if (this.filterKosong)   list = list.filter(s => s.qty === 0);
      else if (this.filterReorder) list = list.filter(s => s.qty < s.safety);

      list.sort((a, b) => {
        let va = a[this.sortField], vb = b[this.sortField];
        if (typeof va === 'string') va = va.toLowerCase(), vb = vb.toLowerCase();
        if (va < vb) return this.sortAsc ? -1 : 1;
        if (va > vb) return this.sortAsc ?  1 : -1;
        return 0;
      });

      return list;
    },

    totalStok()    { return this.stok.reduce((s, i) => s + i.qty, 0); },
    totalReorder() { return this.stok.filter(s => s.qty < s.safety).length; },
    totalKosong()  { return this.stok.filter(s => s.qty === 0).length; },

    totalHarga() {
      return this.filteredStok.reduce((s, i) => s + i.qty * i.harga, 0);
    },

    toastIcon() {
      if (this.toast.type === 'success') return 'fa-circle-check';
      if (this.toast.type === 'warning') return 'fa-circle-exclamation';
      return 'fa-circle-xmark';
    },

    toastColor() {
      if (this.toast.type === 'success') return '#56a472';
      if (this.toast.type === 'warning') return '#e79455';
      return '#e73952';
    },
  },

  watch: {
    totalReorder(newVal, oldVal) {
      this.reorderCount = newVal;
      if (newVal > oldVal) {
        console.warn('[WATCHER] Jumlah bahan ajar perlu reorder bertambah:', newVal);
      }
    },
    filterUpbjj(newVal) {
      this.filterKategori = '';
      console.log('[WATCHER] UT-Daerah berubah ke:', newVal || '(semua)');
    },
    stok: {
      deep: true,
      handler(newVal) {
        this.reorderCount = newVal.filter(s => s.qty < s.safety).length;
        console.log('[WATCHER] Data stok berubah. Reorder count:', this.reorderCount);
      }
    }
  },

  methods: {
    showToast(message, type) {
      if (this.toast._timer) clearTimeout(this.toast._timer);
      this.toast.message = message;
      this.toast.type    = type || 'success';
      this.toast.show    = true;
      this.toast._timer  = setTimeout(() => { this.toast.show = false; }, 3000);
    },

    setSort(field) {
      if (this.sortField === field) this.sortAsc = !this.sortAsc;
      else { this.sortField = field; this.sortAsc = true; }
    },
    sortIcon(field) {
      if (this.sortField !== field) return '↕';
      return this.sortAsc ? '↑' : '↓';
    },

    resetFilter() {
      this.filterUpbjj = '';
      this.filterKategori = '';
      this.filterReorder = false;
      this.filterKosong = false;
      this.sortField = 'judul';
      this.sortAsc = true;
    },

    formatRupiah(n) {
      return 'Rp ' + Number(n).toLocaleString('id-ID');
    },

    openAddModal() {
      this.newItem = { kode:'', judul:'', kategori:'', upbjj:'', lokasiRak:'', harga:'', qty:'', safety:'', catatanHTML:'' };
      this.addErrors = {};
      this.showAddModal = true;
    },
    validateAdd() {
      const e = {};
      if (!this.newItem.kode.trim())      e.kode      = 'Kode tidak boleh kosong';
      else if (this.stok.find(s => s.kode === this.newItem.kode.trim())) e.kode = 'Kode sudah ada';
      if (!this.newItem.judul.trim())     e.judul     = 'Judul tidak boleh kosong';
      if (!this.newItem.kategori)         e.kategori  = 'Pilih kategori';
      if (!this.newItem.upbjj)            e.upbjj     = 'Pilih UT-Daerah';
      if (!this.newItem.lokasiRak.trim()) e.lokasiRak = 'Lokasi rak tidak boleh kosong';
      if (this.newItem.harga === '' || isNaN(this.newItem.harga) || Number(this.newItem.harga) < 0) e.harga  = 'Harga tidak valid';
      if (this.newItem.qty   === '' || isNaN(this.newItem.qty)   || Number(this.newItem.qty)   < 0) e.qty    = 'Qty tidak valid';
      if (this.newItem.safety === ''|| isNaN(this.newItem.safety)|| Number(this.newItem.safety)< 0) e.safety = 'Safety tidak valid';
      this.addErrors = e;
      return Object.keys(e).length === 0;
    },
    submitAdd() {
      if (!this.validateAdd()) return;
      const judul = this.newItem.judul.trim();
      this.stok.push({
        kode:        this.newItem.kode.trim(),
        judul:       judul,
        kategori:    this.newItem.kategori,
        upbjj:       this.newItem.upbjj,
        lokasiRak:   this.newItem.lokasiRak.trim(),
        harga:       Number(this.newItem.harga),
        qty:         Number(this.newItem.qty),
        safety:      Number(this.newItem.safety),
        catatanHTML: this.newItem.catatanHTML,
      });
      this.showAddModal = false;
      this.showToast('Bahan ajar "' + judul + '" berhasil ditambahkan.', 'success');
    },

    openEdit(item) {
      this.editItem = {
        kode:        item.kode,
        judul:       item.judul,
        kategori:    item.kategori,
        upbjj:       item.upbjj,
        lokasiRak:   item.lokasiRak,
        harga:       item.harga,
        qty:         item.qty,
        safety:      item.safety,
        catatanHTML: item.catatanHTML,
      };
      this.editErrors = {};
      this.showEditModal = true;
    },
    validateEdit() {
      const e = {};
      if (!this.editItem.judul.trim())      e.judul     = 'Judul tidak boleh kosong';
      if (!this.editItem.kategori)          e.kategori  = 'Pilih kategori';
      if (!this.editItem.upbjj)             e.upbjj     = 'Pilih UT-Daerah';
      if (!this.editItem.lokasiRak.trim())  e.lokasiRak = 'Lokasi rak tidak boleh kosong';
      if (this.editItem.harga === '' || isNaN(this.editItem.harga) || Number(this.editItem.harga) < 0) e.harga  = 'Harga tidak valid';
      if (this.editItem.qty   === '' || isNaN(this.editItem.qty)   || Number(this.editItem.qty)   < 0) e.qty    = 'Qty tidak valid';
      if (this.editItem.safety === ''|| isNaN(this.editItem.safety)|| Number(this.editItem.safety)< 0) e.safety = 'Safety tidak valid';
      this.editErrors = e;
      return Object.keys(e).length === 0;
    },
    submitEdit() {
      if (!this.validateEdit()) return;
      const idx = this.stok.findIndex(s => s.kode === this.editItem.kode);
      if (idx !== -1) {
        Vue.set(this.stok, idx, {
          kode:        this.editItem.kode,
          judul:       this.editItem.judul.trim(),
          kategori:    this.editItem.kategori,
          upbjj:       this.editItem.upbjj,
          lokasiRak:   this.editItem.lokasiRak.trim(),
          harga:       Number(this.editItem.harga),
          qty:         Number(this.editItem.qty),
          safety:      Number(this.editItem.safety),
          catatanHTML: this.editItem.catatanHTML,
        });
      }
      const judul = this.editItem.judul.trim();
      this.showEditModal = false;
      this.editItem = null;
      this.showToast('Bahan ajar "' + judul + '" berhasil diperbarui.', 'warning');
    },
  },
  mounted() {
    this.reorderCount = this.totalReorder;
  }
});
