import {mountWizard} from "./wizard.mjs";
const catalog={version:"synthetic-shed-0.2",currency:"USD",fields:[
{id:"style",label:"Shed style",type:"choice",required:true,options:[{id:"garden",label:"Garden shed",price:320000},{id:"workshop",label:"Workshop shed",price:520000}]},
{id:"length",label:"Length (feet)",type:"number",min:8,max:24,step:2,included:8,unitPrice:22000,required:true},
{id:"power",label:"Workshop electrical options",type:"multi",default:[],when:{style:"workshop"},options:[{id:"outlets",label:"Electrical package",price:null}]},
{id:"finish",label:"Finish options",type:"multi",default:[],options:[{id:"paint",label:"Painted finish",price:45000}]}
]};mountWizard({catalog,groups:[["style"],["length"],["power","finish"]],titles:["Choose style","Choose dimensions","Select options","Build summary"],summaryTitle:"SYNTHETIC SHED BUILD"});
