import {blank, type RecordLine} from "./entry";
// Original illustrative sentences and fictional titles. These never enter a personal library automatically.
const exampleRows=[
  ["研究背景","Despite significant advances in deep learning, the ability to generalize to unseen environments remains a fundamental challenge.","remains a fundamental challenge","Learning Beyond the Training Distribution","深度学习,问题引出","先承认领域进展，再指出尚未解决的核心难题。",true],
  ["方法描述","To bridge this gap, we propose a lightweight framework that dynamically adapts to changes in network conditions.","To bridge this gap","Adaptive Routing in Dynamic Networks","方法引入,网络优化","用简短的过渡语把前文的不足与本文方法联系起来。",false],
  ["实验结果","The proposed method consistently outperforms existing baselines across a wide range of experimental settings.","consistently outperforms","Benchmarking Robust Learning Systems","性能对比,实验分析","说明优势在多种设置下都成立。",true],
  ["相关工作","While prior studies have largely focused on accuracy, comparatively little attention has been paid to computational cost.","comparatively little attention","Revisiting the Cost of Inference","研究空白,对比","用两个分句对照已有研究的侧重点与欠缺之处。",false],
  ["讨论分析","Taken together, these findings suggest that the choice of representation matters more than model complexity.","Taken together","Revisiting the Cost of Inference","结果解读,因果分析","综合多项观察，用 suggest 保持结论的审慎。",false],
  ["总结展望","An interesting direction for future work is to extend the framework to settings with limited supervision.","An interesting direction for future work","Learning Beyond the Training Distribution","未来工作,深度学习","提出一个可以验证的后续方向。",false],
  ["研究背景","The value of a model lies in the questions it helps us answer.","lies in the questions","Beyond Prediction","模型评价,问题引出","用一个简短的判断句引出研究动机。",false],
  ["实验结果","The gains are most pronounced when training data are scarce, suggesting that the model makes better use of each observation.","most pronounced","Learning from Sparse Observations","性能对比,实验分析","先说明提升最明显的场景，再给出可能的原因。",true]
] as const;
export function examples(today:number):RecordLine[]{
  return exampleRows.map(([textType,text,highlight,source,tags,note,favorite],i)=>{
    const created=today-i*86400000;
    return {...blank,id:"sample-"+i,category:textType,text,source,highlight,tags:tags.split(","),favorite,note,created,updated:created,page:"p. "+(i+2)};
  });
}
