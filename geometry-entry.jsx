import {createRoot} from 'react-dom/client'
import Geometry from './Geometry.jsx'
createRoot(document.getElementById('app')).render(<Geometry back={()=>location.href='ger.html#library'} home={()=>location.href='ger.html'}/>)
