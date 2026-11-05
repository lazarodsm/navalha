export const shopPhotos=[
 {id:"classic",name:"Clássica",src:"/fotos/classica.jpg",author:"Nathon Oski",source:"https://unsplash.com/photos/EW_rqoSdDes"},
 {id:"retro",name:"Retrô",src:"/fotos/retro.jpg",author:"Erik Mclean",source:"https://unsplash.com/photos/yzv0vHsH7bQ"},
 {id:"modern",name:"Moderna",src:"/fotos/moderna.jpg",author:"Gul Fatima",source:"https://unsplash.com/photos/wcY-Qdk2qZ0"},
 {id:"urban",name:"Urbana",src:"/fotos/urbana.jpg",author:"František Čaník",source:"https://unsplash.com/photos/XG5OAQYxi4g"}
];
export const barberPhotos=["Verde","Areia","Azul","Vinho"].map((name,i)=>({id:"avatar"+i,name,src:"/avatares/"+i+".svg"}));
export function profileImage(value,kind="shop",shop=""){
 if(value?.draftPhoto)return value.draftPhoto;
 if(value?.photoKey)return "/api/profile-photo?"+new URLSearchParams({shop,kind,id:value.photoKey});
 const presets=kind==="shop"?shopPhotos:barberPhotos;
 return (presets.find(p=>p.id===value?.photoPreset)||presets[0]).src;
}
