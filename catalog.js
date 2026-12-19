import {explanation} from './reference/descriptions.js'

export const categories=['Бүх эд анги','Гэрийн мод','Бүрээс','Оосор, бүслүүр','Тавилга, эдлэл']
const materials={
 khana:'Мод, арьсан үдээс',uni:'Мод, арьс, будаг',door:'Мод, төмөр, гууль',bagana:'Мод, будаг',toono:'Мод, будаг, төмөр',
 inner_liner:'Даавуу',outer_roof:'Цагаан даавуу',outer_wall:'Цагаан даавуу',rain_sheet:'Хамгаалалтын даавуу',roof_felt:'Ноосон эсгий',wall_felt:'Ноосон эсгий',orh:'Эсгий, даавуу',skirt:'Эсгий',
 roof_tie:'Сүлжмэл оосор',belt:'Сүлжмэл уяа',chagtaga:'Хялгас, арьс',hoslon:'Хээтэй тууз',wall_lace:'Арьс',jamb_tie:'Арьс',
 saddle:'Мод, арьс, металл',case:'Мод, гууль',bed:'Мод, будаг',box:'Мод, металл',box_east:'Арьс, гууль',chest:'Мод, гууль',stool:'Мод',shrine:'Мод, будаг',altar:'Мод, будаг',shelf:'Мод, гууль',tea_table:'Мод, будаг',table:'Мод, будаг',entry_rack:'Мод, арьс',
 kettle:'Гууль, мод',churn:'Мод, металл',pot_lid:'Мод',pot:'Ширэм',flask:'Гууль',jar:'Гууль',bowl:'Мод, мөнгө',pail:'Зэс, гууль, мод',container:'Мод, гууль, хүрэл',hearth:'Төмөр',
 mattress:'Эсгий, даавуу',pillow:'Даавуу',quilt:'Нэхмэл даавуу',hanging:'Нэхмэл, арьс',seat:'Хээтэй даавуу',entry_mat:'Эсгий, нэхмэл',floor:'Эсгий',quilted_mat:'Ширмэл эсгий'
}
const extras={
 table:'Голомт, бурхны ширээ хоёрын дунд байрлах модон ширээ. Дээр нь мөнгөн аяга, гуулин домбо өржээ.',
 belt:'Энэ гэрт дээд, дунд, доод гурван бүслүүр бий. Тэдгээрийг туурганы гадуур тойруулж, хоёр үзүүрийг хаалганы хатавчинд бэхэлнэ.',
 roof_tie:'Өрхний дөрвөн буланд бэхэлсэн оосроос татаж өрхийг сөхөх, бүтээх, салхинд хийсэхээс хамгаалахад хэрэглэнэ.',
 wall_lace:'Дэлгэсэн хоёр ханын захыг зөрүүлэн нийлүүлж, боолтоор уяж бэхэлнэ.',
 chagtaga:'Тоононоос гэрийн гол руу унжуулдаг хялгасан уяа. Гэр барихад тооныг тогтоон барихад хэрэглэнэ.',
 hoslon:'Ханыг дэлгэж дугуйруулсны дараа гадуур нь тойруулж татдаг уяа. Хошлон нь ханын тойргийг барина.',
 orh:'Тоононы нээлхийг халхалж, гэрэл ба агаар орох хэмжээг тохируулна.',
 jamb_tie:'Ханын үзүүрийг хаалганы хатавчтай холбож бэхэлнэ.',entry_mat:'Үүдний дотор дэвсдэг хээтэй олбог.',
 hanging:'Орны дэргэдэх ханын сараалжийг бүрхсэн хээтэй хивс.',entry_rack:'Үүдний дэргэд хувцас, ахуйн эдлэл өлгөхөд хэрэглэнэ.',
 shelf:'Гал тогооны сав суулгыг байрлуулдаг тавиур.',hearth:'Хос баганын дунд байрлах, тогоо тулж гал түлэх гурван хөлтэй тулга.'
}
export function family(id){return id.replace(/_(?:[0-9]+|west|east|upper)$/,'')}
const fmt=x=>Number((x*100).toFixed(1))
function sizeText(k,s){
 const long=Math.max(s.x,s.z)
 const span=fmt(long),height=fmt(s.y)
 switch(k){
  case 'khana':return 'Өндөр '+height+' см · дэлгэсэн нум ≈ 2.87 м'
  case 'uni':return 'Урт ≈ 2.04 м'
  case 'bagana':return 'Өндөр '+height+' см · иш 5 × 6 см'
  case 'belt':return 'Нэг ороолт ≈ 14.8 м'
  case 'toono':case 'floor':case 'bowl':case 'pot_lid':case 'pot':return 'Голч '+span+' см'
  case 'hoslon':case 'skirt':case 'outer_wall':case 'inner_liner':case 'outer_roof':case 'roof_felt':case 'wall_felt':case 'rain_sheet':return 'Голч '+span+' см · өндөр '+height+' см'
  case 'door':return 'Өргөн 105 см · өндөр 145 см'
  default:return [s.x,s.z,s.y].map(fmt).join(' × ')+' см'
 }
}
export function describe(node,size,nodes){
 const id=node.name,k=family(id),g=node.userData.group
 const type=g==='GER_STRUCTURE'?1:g==='GER_COVERINGS'?2:g==='GER_ROPES'?3:4
 const material=materials[id]||materials[k]
 const text=id==='hearth'&&node.getObjectByName('flue')
   ?'Хоёр баганын дунд төмөр зуух байрлана. Зууханд холбосон яндан тооноор гарч, утааг гадагшлуулна.'
   :extras[k]||explanation(id)
 if(!material||!text)throw Error('Missing part information: '+id)
 return {id,k,type,title:node.userData.mn,material,text,count:nodes.filter(n=>family(n.name)===k).length,size:sizeText(k,size)}
}
