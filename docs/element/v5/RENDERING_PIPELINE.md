# İki kameralı çizim
Three.js r170 WebGL2 yolunu koru. cinema.mjs her görünümde aynı doğrusal HDR hedefini yeniden kullanır. Düşük ayarda doğrudan çizim vardır. WebGPU geçişi mevcut GLSL ve onBeforeCompile katmanlarının yeniden yazılmasını gerektiriyor.

wharf.mjs dünya konumundan ıslaklık, görüş yönünden gökyüzü parlaması hesaplar. Bu yaklaşık yansıma sahne nesnelerini içermez. inlet.mjs katı ve aydınlık cepheleri ayrı InstancedMesh gruplarında tutar. Duman ve ortak tahliye tek Points grubudur. Düşük profilde çatı, saç, kol kesitleri ve parçacık sayısı azalır. İki kamera aynı simülasyon adımını görmelidir.
