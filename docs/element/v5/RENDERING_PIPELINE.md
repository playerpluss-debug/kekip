# İki kameralı çizim
Three.js r170 WebGL2 yolunu koru. cinema.mjs her görünümde aynı doğrusal HDR hedefini yeniden kullanır. Düşük ayarda doğrudan çizim vardır. WebGPU geçişi mevcut GLSL ve onBeforeCompile katmanlarının yeniden yazılmasını gerektiriyor.

wharf.mjs dünya konumundan ıslaklık, görüş yönünden gökyüzü parlaması hesaplar. Bu yaklaşık yansıma sahne nesnelerini içermez. inlet.mjs katı ve aydınlık cepheleri ayrı InstancedMesh gruplarında tutar. Duman ve ortak tahliye tek Points grubudur. Düşük profilde çatı, saç, kol kesitleri ve parçacık sayısı azalır. İki kamera aynı simülasyon adımını görmelidir.

## Bahçe
Three.js r170 ve WebGL2. İki kamera tek sahneyi ve simülasyonu paylaşır. Dengeli tek gölge geçişi yapar. Ekonomik doğrudan çizim, düşük örnek sayısı ve daha kısa bitki mesafesi kullanır. InstancedMesh grupları ve birleştirilmiş tüpler iki oyuncunun ortak mesafe sınırı içinde tutulur. Kamera derinliğine bağlı noktalı solma her görünümde ayrı hesaplanır. Su akışı, güneş lekeleri ve böcek kabuğunda bakışa bağlı renk yaklaşık gölgelendirici efektleridir. Gerçek kırılma ve çevre yansıması yok. Blender dizileri, damarlı yapraklar ve yerel dokular için harici ağ isteği gerekmez.
