<?php
/**
 * 問い合わせの控え（Flamingo の受信メッセージと迷惑メール）を、届いてから1年で完全に消す（WPCode の PHP スニペット。「どこでも実行」）
 * 1日1回、夜中に動く。消したものは元に戻せない。止める時はこのスニペットを停止する。
 * アドレス帳・お店のメール・ほかの記事やページには触らない。元は GitHub の assets/wp/tsk-retention.php。
 */
if ( ! defined( 'ABSPATH' ) ) {
	return;
}

if ( ! function_exists( 'tsk_retention_run' ) ) :

function tsk_retention_run() {
	$limit = strtotime( '-1 year' );
	$ids   = get_posts(
		array(
			'post_type'        => 'flamingo_inbound',
			'post_status'      => array( 'publish', 'flamingo-spam', 'trash' ),
			'posts_per_page'   => 200,
			'orderby'          => 'date',
			'order'            => 'ASC',
			'fields'           => 'ids',
			'suppress_filters' => true,
			'date_query'       => array( array( 'column' => 'post_date_gmt', 'before' => gmdate( 'Y-m-d H:i:s', $limit ) ) ),
		)
	);
	$done = 0;
	foreach ( $ids as $id ) {
		$post = get_post( $id );
		$when = $post ? get_post_datetime( $post, 'date', 'gmt' ) : false; // 日付が読めないものは消さない
		$time = $when ? $when->getTimestamp() : 0;
		if ( $post && 'flamingo_inbound' === $post->post_type && $time > 0 && $time < $limit && wp_delete_post( $id, true ) ) {
			$done++;
		}
	}
	update_option( 'tsk_retention_last', array( 'time' => time(), 'deleted' => $done ), false );
	return $done;
}
add_action( 'tsk_retention_daily', 'tsk_retention_run' );

function tsk_retention_schedule() {
	if ( ! wp_next_scheduled( 'tsk_retention_daily' ) ) {
		$next = new DateTimeImmutable( 'tomorrow 03:30', wp_timezone() );
		wp_schedule_event( $next->getTimestamp(), 'daily', 'tsk_retention_daily' );
	}
}
add_action( 'init', 'tsk_retention_schedule' );

endif;
