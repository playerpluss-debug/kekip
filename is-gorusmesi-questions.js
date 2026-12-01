'use strict';
const templates=[
j=>j+' olarak ilk iş gününüzü nasıl planlarsınız?',
j=>j+' pozisyonunda en önemli beceri sizce nedir?',
j=>j+' olarak memnun olmayan bir müşteriyi nasıl ikna edersiniz?',
j=>j+' olarak bütün ekip işe gelmezse ne yaparsınız?',
j=>j+' olarak bütçeniz yarıya düşerse nasıl çözüm bulursunuz?',
j=>j+' olarak patronunuz bir penguen çıkarsa ne yaparsınız?',
j=>j+' olarak işinizi bir uzaylıya nasıl anlatırsınız?',
j=>j+' olarak rakibinizin iki katı maaşı neden hak ediyorsunuz?',
j=>j+' olarak imkânsız görünen bir görevi nasıl tamamlarsınız?',
j=>j+' olarak bir dakikada şirketi nasıl kurtarırsınız?'];
function question(job,round,index,number,mode,strength){if(strength&&number===3)return 'Özgeçmişindeki en güçlü yeteneğini bu işte nasıl kullanırsın?';const pool=mode==='chaos'?[5,6,9,3,4,7]:mode==='boss'?[3,4,7,8,9,2]:[0,1,2,3,4,5,6,7,8,9];return templates[pool[(round+index+number-2)%pool.length]](job)}
module.exports={question,templates};