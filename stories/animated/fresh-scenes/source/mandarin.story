story 2
label arrival
scene library
show Lin neutral at room_center
show Mei neutral at reading_table
camera wide cut
I: 我走过去，看见桌子上有一本书。
Lin: 这里有人吗？
Mei: 有。我给她留的。
I: 我的手停在半空。
choice response
option leave "那我去那边坐。" -> leave
option ask "她什么时候来？" -> ask
label leave
Mei: 等一下，你去哪？
goto truth
label ask
Mei: 她已经到了。
goto truth
label truth
Lin: 谁啊？我怎么没看见？
Mei: 是你啊。你昨天说，一个人看书没意思。
I: 她把书拿了起来。原来，那本书是替我占座的。
Lin: 那书呢？它也要坐吗？
Mei: 它今天坐得比你久。让它站一会儿吧！
I: 我坐下来。她把书打开，我们一起看。
end
